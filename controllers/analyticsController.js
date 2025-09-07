const axios = require('axios');

/**
 * Proxy ride history from external Booking Service API
 * Expects BOOKING_API_BASE_URL in environment
 * Passes through Authorization header and query params: page, limit, status
 */
exports.getRideHistory = async (req, res) => {
  try {
    const baseUrl = process.env.BOOKING_API_BASE_URL;
    if (!baseUrl) {
      return res.status(500).json({ message: 'BOOKING_API_BASE_URL not configured' });
    }

    const { page, limit, status } = req.query;
    const params = {};
    if (page !== undefined) params.page = page;
    if (limit !== undefined) params.limit = limit;
    if (status !== undefined) params.status = status;

    const response = await axios.get(`${baseUrl}/v1/analytics/rides/history`, {
      params,
      headers: {
        Authorization: req.headers.authorization || '',
        'Content-Type': 'application/json'
      },
      validateStatus: () => true
    });

    return res.status(response.status).json(response.data);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

