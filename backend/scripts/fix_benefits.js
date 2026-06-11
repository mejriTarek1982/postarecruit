import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Config to load .env from parent directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// .env is in backend/.env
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

const fixBenefits = async () => {
    await connectDB();

    try {
        // Get the raw collection to bypass Mongoose Schema casting
        const collection = mongoose.connection.collection('jobs');

        // Find documents where benefits is an array
        const cursor = collection.find({ benefits: { $type: "array" } });
        const jobs = await cursor.toArray();

        console.log(`Found ${jobs.length} jobs with Array benefits.`);

        for (const job of jobs) {
            const newBenefits = Array.isArray(job.benefits) ? job.benefits.join('\n') : String(job.benefits);

            await collection.updateOne(
                { _id: job._id },
                { $set: { benefits: newBenefits } }
            );
            console.log(`Updated job ${job._id}`);
        }

        console.log('Migration completed.');
        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
};

fixBenefits();
