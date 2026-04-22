import express from 'express';
import type { Express, NextFunction, Request, Response } from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import {rateLimit} from 'express-rate-limit';
import { ErrorMiddleware } from './middleware/error.js';
import dotenv from 'dotenv';

dotenv.config();





export const app: Express = express();

// body parser middleware to parse JSON request bodies
app.use(express.json());

// cookie parser middleware to parse cookies
app.use(cookieParser());

// cors middleware to allow cross-origin requests from the frontend
app.use(cors({
  origin:'https://e-commerce-store-frontend-ten.vercel.app', // replace with your frontend URL
  credentials: true, // allow cookies to be sent with requests
}));


// api requests limiter middleware to prevent abuse
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  standardHeaders:'draft-7',
  legacyHeaders: false, 
});
app.use(limiter);




// routes
app.use("/api/v1",userRouter);



// testing route
app.get("/test",(req:Request,res:Response,next:NextFunction)=>{
    res.status(200).json({
        success:true,
        message:"Server is running"
    });
});


// unknown route handler
app.use("*",(req:Request,res:Response,next:NextFunction)=>{
    const err = new Error(`Route ${req.originalUrl} not found`) as any;
    err.statusCode =404;
    next(err);
});




//middleware calls
app.use(limiter);

app.use(ErrorMiddleware);
