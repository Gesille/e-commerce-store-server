
import { app } from "./app.js";
import { initSocketServer } from "./socketServer.js";
import connectDB from "./utils/db.js";
import { v2 as cloudinary } from "cloudinary";
import http from "http";
import dotenv from "dotenv";

dotenv.config();
console.log(process.env.ACCESS_TOKEN); 
console.log(process.env.REFRESH_TOKEN);


const server = http.createServer(app);



// configure Cloudinary with environment variables
const {
  CLOUD_NAME,
  CLOUD_API_KEY,
  CLOUD_SECRET_KEY
} = process.env;

if (!CLOUD_NAME || !CLOUD_API_KEY || !CLOUD_SECRET_KEY) {
  throw new Error("Missing Cloudinary environment variables");
}

cloudinary.config({
  cloud_name: CLOUD_NAME,
  api_key: CLOUD_API_KEY,
  api_secret: CLOUD_SECRET_KEY,
});

// initialize socket server
initSocketServer(server);

// start the server and connect to the database
server.listen(process.env.PORT, () => {
    console.log(`Server is connected with port ${process.env.PORT}`);
    connectDB();
});
