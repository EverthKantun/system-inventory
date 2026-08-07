const dashboardService = require('../services/dashboardService');

const obtenerDashboard = async (req, res, next) => {
  try {
    const result = await dashboardService.obtenerResumenDashboard();
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  obtenerDashboard
};
