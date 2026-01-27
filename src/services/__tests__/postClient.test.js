const axios = require('axios');
const { getPostById } = require('../postClient');

jest.mock('axios');

describe('getPostById', () => {
  afterEach(() => jest.resetAllMocks());

  it('returns post when response has status 200 and data.post', async () => {
    axios.get.mockResolvedValue({ status: 200, data: { post: { id: '1', title: 'hello' } } });
    const res = await getPostById('1');
    expect(res).toEqual({ id: '1', title: 'hello' });
  });

  it('returns data root when response has status 200 and data root', async () => {
    axios.get.mockResolvedValue({ status: 200, data: { id: '2', title: 'root' } });
    const res = await getPostById('2');
    expect(res).toEqual({ id: '2', title: 'root' });
  });

  it('returns null when remote service returns 404', async () => {
    const err = { response: { status: 404 } };
    axios.get.mockRejectedValue(err);
    const res = await getPostById('3');
    expect(res).toBeNull();
  });

  it('returns null on network/error and does not throw', async () => {
    const err = new Error('network error');
    axios.get.mockRejectedValue(err);
    const res = await getPostById('4');
    expect(res).toBeNull();
  });
});
