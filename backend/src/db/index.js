import mongoose from "mongoose";
import { env } from "../config/env.js";

mongoose.set("strictQuery", true);

const connectDB = async () => {
    try {
        await mongoose.connect(env.mongoUri, {
            serverSelectionTimeoutMS: 10_000,
        });
        console.log("MongoDB connected");
    } catch (error) {
        console.error("MongoDB connection error:", error.message);
        process.exit(1);
    }
};

export default connectDB;
