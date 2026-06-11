
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const checkDb = async () => {
    try {
        const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/jobconnect';
        console.log('Connecting to:', mongoUri);
        await mongoose.connect(mongoUri);
        console.log('Connected to MongoDB');

        const jobCount = await mongoose.connection.db.collection('jobs').countDocuments();
        console.log(`Total Jobs in DB: ${jobCount}`);

        if (jobCount > 0) {
            const jobs = await mongoose.connection.db.collection('jobs').find().limit(3).toArray();
            console.log('Sample Jobs:', JSON.stringify(jobs, null, 2));
        }

        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

checkDb();
