const express = require("express");
const userRouter = express.Router();
const auth = require('../middleware/auth')
const userController = require("../controllers/userController");

userRouter.post("/signup", userController.Signup);
userRouter.post("/login", userController.Login);
userRouter.post("/logout", userController.Logout);
userRouter.post("/sendOtp", auth.getUserId,userController.sendOtp);
userRouter.post("/verify-otp", auth.getUserId, userController.verifyOtp);
userRouter.post("/reset-password", userController.resetPasswordOtp)
userRouter.post("/reset-password-verify", userController.verifyResetPasswordOtpAndChangePassword)

module.exports = userRouter;
