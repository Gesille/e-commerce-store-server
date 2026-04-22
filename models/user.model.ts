import mongoose, { Document, Model, Schema } from "mongoose";
require("dotenv").config();
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const emailRegexPattern: RegExp = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ROLES = {
  USER: "user",
  ADMIN: "admin",
  
};

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  avatar: {
    public_id: string;
    url: string;
  };
  role: string;
  isVerified: boolean;
  orders: Array<{ orderId: string }>;
  
  comparePassword: (password: string) => Promise<boolean>;
  SignAccessToken: () => string;
  SignRefreshToken: () => string;
  hasRole: (roles: string[]) => boolean;
}

const userSchema: Schema<IUser> = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Please enter your name"],
    },
    email: {
      type: String,
      required: [true, "Please enter your email"],
      validate: {
        validator: function (value: string) {
          return emailRegexPattern.test(value);
        },
        message: "Please enter valid email",
      },
      unique: true,
    },
    password: {
      type: String,
      minlength: [6, "Password must be at least 6 character"],
      select: false,
      required: [true, "Please enter valid password"],
    },
    avatar: {
      public_id: String,
      url: String,
    },
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: "user",
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    orders: [
      {
        orderId: String,
      },
    ],
   
  },
  { timestamps: true }
);

//Mash Password before saving
userSchema.pre<IUser>("save", async function (next) {
  if (!this.isModified("password")) {
    next();
  }
  //10 round is to hard
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

//sign access token
userSchema.methods.SignAccessToken = function () {

 const accessTokenSecret = process.env.ACCESS_TOKEN;
  if (!accessTokenSecret) {
    throw new Error('ACCESS_TOKEN is not defined');
  }
  return jwt.sign({ id: this._id }, accessTokenSecret, { expiresIn: "5m" });

};

//signrefresh token
userSchema.methods.SignRefreshToken = function () {
  const refreshTokenSecret = process.env.REFRESH_TOKEN;
  if (!refreshTokenSecret) {
    throw new Error('REFRESH_TOKEN is not defined');
  }
  return jwt.sign({ id: this._id }, refreshTokenSecret, { expiresIn: "3d" });
};

//compare password
userSchema.methods.comparePassword = async function (
  enteredPassword: string
): Promise<boolean> {
  return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.hasRole = function (roles: string[]): boolean {
  return roles.includes(this.role);
};

const userModel: Model<IUser> = mongoose.model("User", userSchema);
export default userModel;
