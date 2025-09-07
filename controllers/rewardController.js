const axios = require('axios');
const { models } = require('../models');

function getRewardScheme() {
  const scheme = (process.env.REWARD_SCHEME || 'fare').toLowerCase();
  return scheme === 'count' ? 'count' : 'fare';
}

function getPointsPerCurrencyUnit() {
  const value = Number(process.env.REWARD_POINTS_PER_CURRENCY || 1);
  return Number.isFinite(value) && value > 0 ? value : 1;
}

async function fetchCompletedRides({ baseUrl, authHeader, page = 1, limit = 100 }) {
  const response = await axios.get(`${baseUrl}/v1/analytics/rides/history`, {
    params: { status: 'completed', page, limit },
    headers: { Authorization: authHeader || '' },
    validateStatus: () => true
  });
  if (response.status >= 400) {
    const message = response.data?.message || 'Failed to fetch trip history';
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return response.data;
}

exports.getMyRewards = async (req, res) => {
  try {
    if (!req.user || req.user.type !== 'passenger') {
      return res.status(403).json({ message: 'Only passengers can access rewards' });
    }
    const row = await models.Passenger.findByPk(req.user.id);
    if (!row) return res.status(404).json({ message: 'Passenger not found' });
    return res.json({ passengerId: row.id, rewardPoints: row.rewardPoints });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.syncMyRewards = async (req, res) => {
  try {
    if (!req.user || req.user.type !== 'passenger') {
      return res.status(403).json({ message: 'Only passengers can sync rewards' });
    }

    const baseUrl = process.env.BOOKING_API_BASE_URL;
    if (!baseUrl) {
      return res.status(500).json({ message: 'BOOKING_API_BASE_URL not configured' });
    }

    const authHeader = req.headers.authorization || '';
    const limit = 100;
    let page = 1;
    let totalFare = 0;
    let totalCount = 0;
    let safety = 0;

    while (safety < 100) {
      safety += 1;
      const data = await fetchCompletedRides({ baseUrl, authHeader, page, limit });
      const rides = Array.isArray(data?.items) ? data.items : (Array.isArray(data?.data) ? data.data : []);
      if (!rides.length) break;
      for (const ride of rides) {
        const fare = Number(ride?.fare);
        if (Number.isFinite(fare)) totalFare += fare;
        totalCount += 1;
      }
      if (rides.length < limit) break;
      page += 1;
    }

    const scheme = getRewardScheme();
    let rewardPoints;
    if (scheme === 'count') {
      rewardPoints = totalCount;
    } else {
      const pointsPerCurrency = getPointsPerCurrencyUnit();
      rewardPoints = Math.floor(totalFare * pointsPerCurrency);
    }

    await models.Passenger.update({ rewardPoints }, { where: { id: req.user.id } });
    const updated = await models.Passenger.findByPk(req.user.id);
    return res.json({
      passengerId: updated.id,
      rewardPoints: updated.rewardPoints,
      completedRides: totalCount,
      totalFare
    });
  } catch (err) {
    const status = err.status || 500;
    return res.status(status).json({ message: err.message });
  }
};

