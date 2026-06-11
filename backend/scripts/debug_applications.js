import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import Application from '../models/Application.js';
import Job from '../models/Job.js';

// Config to load .env from parent directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// .env is in backend/.env, which is one level up from backend/scripts/
dotenv.config({ path: path.join(__dirname, '../.env') });

const connectDB = async () => {
    try {
        const uri = process.env.MONGODB_URI || "mongodb+srv://kodsmejri2016:MyNewPassword123!@cluster0.oft6t.mongodb.net/jobconnect?retryWrites=true&w=majority&appName=Cluster0";
        const conn = await mongoose.connect(uri);
        console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
};

const checkApplications = async () => {
    await connectDB();

    try {
        // Find recent applications
        const apps = await Application.find().sort({ createdAt: -1 }).limit(5);
        console.log(`Found ${apps.length} recent applications.`);

        for (const app of apps) {
            console.log(`App ID: ${app._id}, Job ID: ${app.jobId}, Candidate: ${app.candidateId}, Created: ${app.createdAt}`);

            // Delete this app to let user retry?
            // Uncomment to delete
            await Application.findByIdAndDelete(app._id);
            console.log(`Deleted App ID: ${app._id} to allow retry.`);
        }

        process.exit(0);
    } catch (error) {
        console.error('Check failed:', error);
        process.exit(1);
    }
};

checkApplications();
