
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const checkRemoteDb = async () => {
    try {
        const mongoUri = process.env.MONGODB_URI;
        if (!mongoUri) {
            console.error('MONGODB_URI is missing in .env');
            process.exit(1);
        }
        console.log('Connecting to Atlas...');
        await mongoose.connect(mongoUri);
        console.log('Connected to MongoDB Atlas');

        const jobCount = await mongoose.connection.db.collection('jobs').countDocuments();
        console.log(`Total Jobs in Atlas DB: ${jobCount}`);

        if (jobCount > 0) {
            const jobs = await mongoose.connection.db.collection('jobs').find().limit(1).toArray();
            console.log('Sample Job:', JSON.stringify(jobs[0], null, 2));
        } else {
            console.log('Database is empty!');
        }

        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

checkRemoteDb();
