const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/userModel");
const transporter = require("../config/mail");

function createJwtToken(id) {
  const token = jwt.sign({ id }, process.env.jwtSecretKey, {
    expiresIn: "7d",
  });
  return token;
}

exports.Signup = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.json({
      success: false,
      message: "Missing Details",
    });
  }

  try {
    const userExist = await User.findOne({ email });
    if (userExist) {
      // user already there
      return res.json({
        success: false,
        message: "User already exists with same Email Address.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      name,
      email,
      password: hashedPassword,
    });
    await newUser.save();

    const token = createJwtToken(newUser._id);

    console.log("take");
    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.Node_Env == "production",
      sameSite: process.env.Node_Env == "production" ? "none" : "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    // send welcome Email
    const mailOptions = {
      from: process.env.SENDER_EMAIL,
      to: newUser.email,
      subject: "Welcome to Anil Authentication",
      text: "Congrats",
    };
    await transporter.sendMail(mailOptions);

    return res.status(201).json({
      success: true,
      message: "Register success!!",
    });
  } catch (error) {
    console.log(error);
    return res.status(501).json({
      success: false,
      message: "Error occured!!!",
    });
  }
};

exports.Login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(404).json({
      success: false,
      message: "Missing Details",
    });
  }

  const userExist = await User.findOne({ email });
  if (!userExist) {
    return res.json({
      success: false,
      message: "User not exist",
    });
  }

  //compare the passwords.
  const isMatch = await bcrypt.compare(password, userExist.password);

  if (!isMatch) {
    return res.json({
      success: false,
      message: "Password not match!!!",
    });
  }

  const token = createJwtToken(userExist._id);

  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.Node_Env == "production",
    sameSite: process.env.Node_Env == "production" ? "none" : "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.status(200).json({
    success: true,
    message: "Login success",
  });
};

exports.Logout = async (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.Node_Env == "production",
    sameSite: process.env.Node_Env == "production" ? "none" : "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({
    success: true,
    message: "Successfully Logou!!!",
  });
};

exports.sendOtp = async (req, res) => {
  const { userId } = req;

  const user = await User.findById(userId);

  if (user.isVerified) {
    return res.json({
      success: false,
      message: "Account already verified.!!",
    });
  }

  const otp = String(Math.floor(Math.random() * 50000));
  user.otp = otp;
  user.OtpExpireAt = Date.now() + 24 * 60 * 60 * 1000;
  await user.save();
  const mailOptions = {
    from: process.env.SENDER_EMAIL,
    to: user.email,
    subject: "OTP FOR VERIFICATION",
    text: `Your OTP is ${otp} and Expires in ${user.OtpExpireAt}`,
  };

  transporter.sendMail(mailOptions);
  return res.json({
    success: true,
    message: "Otp send success",
  });
};

exports.verifyOtp = async (req, res) => {
  const { userId } = req;
  const { otp } = req.body;
  // check for userid, otp for there...

  if (!userId || !otp)
    return res.json({ success: false, message: "missing detail" });

  const user = await User.findById(userId);
  const dbOtp = user.otp;
  if (dbOtp != otp) {
    return res.json({ success: false, message: "invalid otp" });
  }
  if (user.OtpExpireAt < Date.now())
    return res.json({ success: false, message: "OTP Expired!!!" });
  user.isVerified = true;
  user.otp = "";
  user.OtpExpireAt = 0;
  await user.save();

  return res.json({ success: true, message: "OTP Entered is correct" });
};

exports.resetPasswordOtp = async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.json({
      success: false,
      message: "Email not found",
    });
  }

  const user = await User.findOne({ email });

  const otp = String(Math.floor(Math.random() * 50000));

  const mailOptions = {
    from: process.env.SENDER_EMAIL,
    to: user.email,
    subject: "Password Reset OTP",
    text: `Your OTP is ${otp}`,
  };
  transporter.sendMail(mailOptions);

  user.resetOtp = otp;
  user.resetOtpExpireAt = Date.now() + 24 * 60 * 60 * 1000;
  await user.save();
  res.json({
    success: true,
    message: "Password reset otp send successfully",
  });
};

exports.verifyResetPasswordOtpAndChangePassword = async (req, res) => {
  const { email, otp, newPassword } = req.body;

  if (!email || !otp || !newPassword) {
    return res.json({
      success: false,
    });
  }

  // compare the otp
  const user = await User.findOne({ email });
  if (user.resetOtp != otp) {
    return res.json({
      success: false,
    });
  }

  if (user.resetOtpExpireAt < Date.now()) {
    return res.json({
      success: false,
      message: "OTP expired",
    });
  }

  // change the password.
  const hashedPassword = await bcrypt.hash(newPassword, 10);
  user.password = hashedPassword;
  user.resetOtp = "";
  user.resetOtpExpireAt = 0;
  user.save();
  return res.json({
    success: true,
    message: "password changed!!!",
  });
};
