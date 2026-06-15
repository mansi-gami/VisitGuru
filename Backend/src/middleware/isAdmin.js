const isAdmin = (req, res, next) => {
  try {
    if (req.user && req.user.role === 'admin') {
      next();
    } else {
      return res.status(403).json({
        success: false,
        message: 'Only admin is allowed to perform this action.',
      });
    }
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized access.',
      error: error.message,
    });
  }
};

module.exports = isAdmin;
