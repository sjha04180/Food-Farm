const mongoose = require('mongoose');

let cached = global._mongooseCache;
if (!cached) {
    cached = global._mongooseCache = { conn: null, promise: null };
}

const connectDB = async () => {
    if (!process.env.MONGODB_URI) {
        throw new Error('MONGODB_URI environment variable is not set');
    }

    if (cached.conn && mongoose.connection.readyState === 1) {
        return cached.conn;
    }

    if (!cached.promise) {
        mongoose.set('strictQuery', false);
        cached.promise = mongoose.connect(process.env.MONGODB_URI, {
            bufferCommands: false
        }).then((mongooseInstance) => {
            console.log(`Database Connected: ${mongooseInstance.connection.host}`);
            return mongooseInstance;
        }).catch((error) => {
            cached.promise = null;
            throw error;
        });
    }

    cached.conn = await cached.promise;
    return cached.conn;
};

module.exports = connectDB;