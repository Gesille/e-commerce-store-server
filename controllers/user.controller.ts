import type { Request, Response, NextFunction } from "express";
import userModel, { type IUser } from "../models/user.model.js";
import {
  accessTokenOptions,
  refreshTokenOptions,
  sendToken,
} from "../utils/jwt.js";
import { CatchAsyncError } from "../middleware/catchAsyncError.js";
import ErrorHandler from "../utils/ErrorHandler.js";
import cloudinary from "cloudinary";
import dotenv from "dotenv";
import type { JwtPayload, Secret } from "jsonwebtoken";


import jwt from "jsonwebtoken";
import sendMail from "../utils/sendMail.js";
dotenv.config();

interface IActivationToken {
  token: string;
  activationCode: string;
}

export const createActivationToken = (user: any): IActivationToken => {
  const activationCode = Math.floor(1000 + Math.random() * 9000).toString(); // Generate a 6-digit activation code
  const token = jwt.sign(
    { user, activationCode },
    process.env.ACTIVATION_TOKEN as Secret,
    { expiresIn: "15m" },
  );
  return { token, activationCode };
};

// activation of user
interface IActivationRequest {
  activation_token: string;
  activation_code: string;
}

export const activateUser = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      console.log("Request Body:", req.body);
      const { activation_token, activation_code }: IActivationRequest =
        req.body;
      if (!activation_token || !activation_code) {
        return next(
          new ErrorHandler("Activation token and code are required", 400),
        );
      }

      const newUser: {
        user: IUser;
        activationCode: string;
      } = jwt.verify(
        activation_token,
        process.env.ACTIVATION_SECRET as Secret,
      ) as { user: IUser; activationCode: string };
      if (newUser.activationCode !== activation_code) {
        return next(new ErrorHandler("Invalid activation code", 400));
      }
      const { name, email, password, avatar } = newUser.user;
      const existingUser = await userModel.findOne({ email });
      if (existingUser) {
        return next(new ErrorHandler("Email already exists", 400));
      }
      const user = await userModel.create({
        name,
        email,
        password,
      });
      res.status(201).json({
        success: true,
        message: "User activated successfully",
      });
    } catch (error: any) {
      console.error("Error activating user:", error);
      return next(
        new ErrorHandler(error.message || "Failed to activate user", 400),
      );
    }
  },
);

// update access token
export const updateAccessToken = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const refresh_token = req.cookies.refresh_token as string;
      if (!refresh_token) {
        return next(new ErrorHandler("Refresh token is missing", 400));
      }
      const decoded = jwt.verify(
        refresh_token,
        process.env.REFRESH_TOKEN as Secret,
      ) as JwtPayload;
      const message = "Failed to update access token";
      if (!decoded.id) {
        return next(new ErrorHandler(message, 400));
      }
      const user = await userModel.findById(decoded.id);
      if (!user) {
        return next(new ErrorHandler("User not found", 400));
      }
      const accessToken = jwt.sign(
        { id: user._id },
        process.env.ACCESS_TOKEN as string,
        {
          expiresIn: "5m",
        },
      );
      const refreshToken = jwt.sign(
        { id: user._id },
        process.env.REFRESH_TOKEN as string,
        {
          expiresIn: "3d",
        },
      );
      req.user = user;
      res.cookie("access_token", accessToken, accessTokenOptions);
      res.cookie("refresh_token", refreshToken, refreshTokenOptions);
      next();
    } catch (error: any) {
      console.error("Error updating access token:", error);
      return next(
        new ErrorHandler(error.message || "Failed to update access token", 400),
      );
    }
  },
);




// Register a new user
interface IRegisterationBody {
    name: string;
    email: string;
    password: string;
    avatar?: string;
    role?: string;
}

export const registerationUser = CatchAsyncError(
    async (req: Request, res: Response, next: NextFunction) => {
        try{
            const { name, email, password, role = "user" }: IRegisterationBody = req.body;
            const isEmailExist = await userModel.findOne({ email });
            if (isEmailExist) {
                return next(new ErrorHandler("Email already exists", 400));
            }
            const user :IRegisterationBody = {
                name,
                email,
                password,
                role,
            }
            const activationToken = createActivationToken(user);
            const activaionCode = activationToken.activationCode;
            const data = { user:{name:user.name, email:user.email, password:user.password}, activationCode: activaionCode };
            try{
                await sendMail({
                    email: user.email,
                    subject: "Activate your account",
                    template: "activation-mail.ejs",
                    data
                });
                res.status(201).json({
                    success: true,
                    message: "Registration successful, please check your email to activate your account",
                    activationToken: activationToken.token, // Send the activation token in the response for testing purposes
                });

            }catch(error:any){
                return next(
                    new ErrorHandler(error.message || "Failed to send activation email", 400),
                  );
            }

        }catch(error:any){
            console.error("Error registering user:", error);
            return next(
                new ErrorHandler(error.message || "Failed to register user", 400),
              );
        }
    }
)

