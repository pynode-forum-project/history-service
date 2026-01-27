const historyController = require('../historyController');
const History = require('../../models/History');
const postClient = require('../../services/postClient');

// Mock History with constructor and static methods
jest.mock('../../models/History', () => {
  const ctor = jest.fn().mockImplementation(function (data) {
    Object.assign(this, data);
    this.save = jest.fn().mockResolvedValue(this);
    this.toJSON = () => Object.assign({}, this);
  });
  ctor.findOne = jest.fn().mockResolvedValue(null);
  // chainable find
  ctor.__findResult = [];
  const buildQuery = () => {
    const q = {};
    q.sort = jest.fn().mockImplementation(() => q);
    q.skip = jest.fn().mockImplementation(() => q);
    q.limit = jest.fn().mockImplementation(() => Promise.resolve(ctor.__findResult));
    q.then = (resolve, reject) => resolve(ctor.__findResult);
    return q;
  };
  ctor.find = jest.fn().mockImplementation(() => buildQuery());
  ctor.countDocuments = jest.fn().mockResolvedValue(0);
  return ctor;
});

jest.mock('../../services/postClient', () => ({
  getPostById: jest.fn().mockResolvedValue(null)
}));

describe('historyController', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('recordView', () => {
    test('returns 400 when postId missing', async () => {
      const req = { headers: { 'x-user-id': '1' }, body: {} };
      const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
      const next = jest.fn();

      await historyController.recordView(req, res, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ error: 'Post ID is required' });
    });

    test('updates recent view when found', async () => {
      const recent = { viewDate: new Date(), save: jest.fn(), toJSON: () => ({ id: 'r' }) };
      History.findOne.mockResolvedValue(recent);

      const req = { headers: { 'x-user-id': '2' }, body: { postId: 'p1' } };
      const res = { json: jest.fn(), status: jest.fn().mockReturnThis() };
      const next = jest.fn();

      await historyController.recordView(req, res, next);

      expect(recent.save).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({ message: 'View updated', history: recent.toJSON() });
    });

    test('creates new history when none recent', async () => {
      History.findOne.mockResolvedValue(null);

      const req = { headers: { 'x-user-id': '3' }, body: { postId: 'p2' } };
      const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
      const next = jest.fn();

      await historyController.recordView(req, res, next);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ message: 'View recorded', history: expect.any(Object) }));
    });
  });

  describe('getUserHistory', () => {
    test('returns 403 when requesting other user history', async () => {
      const req = { params: { userId: '10' }, headers: { 'x-user-id': '11' }, query: {} };
      const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
      const next = jest.fn();

      await historyController.getUserHistory(req, res, next);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({ error: 'Access denied' });
    });

    test('returns published histories with post details', async () => {
      const historyEntry = { postId: 'p1', toJSON: () => ({ id: 'h1', postId: 'p1' }) };
      History.__findResult = [historyEntry];
      History.countDocuments.mockResolvedValue(1);
      postClient.getPostById.mockResolvedValue({ _id: 'p1', postId: 'p1', title: 'T', status: 'published', dateCreated: new Date() });

      const req = { params: { userId: '2' }, headers: { 'x-user-id': '2' }, query: {} };
      const res = { json: jest.fn() };
      const next = jest.fn();

      await historyController.getUserHistory(req, res, next);

      expect(History.find).toHaveBeenCalledWith({ userId: 2 });
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ histories: expect.any(Array), total: 1 }));
    });

    test('filters out non-published posts', async () => {
      const h1 = { postId: 'x', toJSON: () => ({ postId: 'x' }) };
      History.__findResult = [h1];
      History.countDocuments.mockResolvedValue(1);
      postClient.getPostById.mockResolvedValue({ _id: 'x', status: 'deleted' });

      const req = { params: { userId: '2' }, headers: { 'x-user-id': '2' }, query: {} };
      const res = { json: jest.fn() };
      const next = jest.fn();

      await historyController.getUserHistory(req, res, next);

      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ histories: expect.any(Array) }));
      const callArg = res.json.mock.calls[0][0];
      expect(callArg.histories.length).toBe(0);
    });
  });

  describe('searchHistory', () => {
    test('returns 403 when requesting other user history', async () => {
      const req = { params: { userId: '10' }, headers: { 'x-user-id': '11' }, query: {} };
      const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
      const next = jest.fn();

      await historyController.searchHistory(req, res, next);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({ error: 'Access denied' });
    });

    test('filters by date', async () => {
      const today = new Date();
      const isoDate = today.toISOString().split('T')[0];
      const hist = { postId: 'pdate', viewDate: today.toISOString(), toJSON: () => ({ postId: 'pdate', viewDate: today.toISOString() }) };
      History.__findResult = [hist];
      postClient.getPostById.mockResolvedValue({ _id: 'pdate', status: 'published', title: 'T', content: 'C', dateCreated: new Date() });

      const req = { params: { userId: '2' }, headers: { 'x-user-id': '2' }, query: { date: isoDate } };
      const res = { json: jest.fn() };
      const next = jest.fn();

      await historyController.searchHistory(req, res, next);

      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ histories: expect.any(Array) }));
      const callArg = res.json.mock.calls[0][0];
      expect(callArg.histories.length).toBe(1);
    });

    test('filters by keyword in title and content', async () => {
      const h1 = { postId: 'kt', viewDate: new Date().toISOString(), toJSON: () => ({ postId: 'kt' }) };
      History.__findResult = [h1];
      postClient.getPostById.mockResolvedValue({ _id: 'kt', status: 'published', title: 'HelloWorld', content: 'Some content' });

      const reqTitle = { params: { userId: '2' }, headers: { 'x-user-id': '2' }, query: { keyword: 'hello' } };
      const resTitle = { json: jest.fn() };
      const next = jest.fn();
      await historyController.searchHistory(reqTitle, resTitle, next);
      expect(resTitle.json).toHaveBeenCalledWith(expect.objectContaining({ histories: expect.any(Array) }));

      // Now test content match
      postClient.getPostById.mockResolvedValue({ _id: 'kc', status: 'published', title: 'X', content: 'ContainsKeyword' });
      History.__findResult = [{ postId: 'kc', viewDate: new Date().toISOString(), toJSON: () => ({ postId: 'kc' }) }];
      const reqContent = { params: { userId: '2' }, headers: { 'x-user-id': '2' }, query: { keyword: 'contains' } };
      const resContent = { json: jest.fn() };
      await historyController.searchHistory(reqContent, resContent, next);
      expect(resContent.json).toHaveBeenCalledWith(expect.objectContaining({ histories: expect.any(Array) }));
    });

    test('skips non-matching keyword results', async () => {
      History.__findResult = [{ postId: 'no', viewDate: new Date().toISOString(), toJSON: () => ({ postId: 'no' }) }];
      postClient.getPostById.mockResolvedValue({ _id: 'no', status: 'published', title: 'alpha', content: 'beta' });

      const req = { params: { userId: '2' }, headers: { 'x-user-id': '2' }, query: { keyword: 'zzz' } };
      const res = { json: jest.fn() };
      const next = jest.fn();

      await historyController.searchHistory(req, res, next);

      const callArg = res.json.mock.calls[0][0];
      expect(callArg.histories.length).toBe(0);
    });

    test('propagates errors to next', async () => {
      History.__findResult = [{ postId: 'err', viewDate: new Date().toISOString(), toJSON: () => ({ postId: 'err' }) }];
      postClient.getPostById.mockImplementation(() => { throw new Error('boom'); });

      const req = { params: { userId: '2' }, headers: { 'x-user-id': '2' }, query: {} };
      const res = { json: jest.fn() };
      const next = jest.fn();

      await historyController.searchHistory(req, res, next);

      expect(next).toHaveBeenCalled();
    });
  });
});
