import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";

async function seedAdmin(){
try{
    await connectDB();
    const name = process.env.ADMIN_NAME;
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if(!email || !password){
        console.log("ADMIN_EMAIL and ADMIN_PASSWORD must be set in server/.env");
    }

    // Idempotency check: don't create duplicate admins on re-runs
    const existingAdmin = await User.findOne({ email });
    if (existingAdmin) {
      console.log(`Admin already exists: ${email}`);
      return;
    }

    
    // User.pre("save") automatically hashes the password
    await User.create({
      name,
      email,
      password,
      role: "admin",
      themePreference: "dark",
    });
 
    console.log(`Seeded admin account: ${email}`);
}
catch (error) {
    console.error("Failed to seed admin:", error.message);
  }
}

seedAdmin();
