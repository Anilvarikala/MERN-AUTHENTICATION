const jwt = require("jsonwebtoken");

exports.getUserId = async (req, res, next) => {
  try {
    const {token} = req.cookies;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "No token. Login again",
      });
    }
    console.log(process.env.jwtSecretKey)
    const decoded = jwt.verify(token, process.env.jwtSecretKey);
    console.log(decoded)

    // THIS is the important line
    req.userId = decoded.id;

    next();
  } catch (error) {
    return res.status(401).json({
      error:error.message,
      success: false,
      message: "Invalid or expired token",
    });
  }
};
