import { MongoClient, type Db, type Collection } from 'mongodb';
import dotenv from 'dotenv';
import type {
  User,
  UserProfile,
  GameProfile,
  Tournament,
  TournamentRegistration,
  Coupon,
  CouponUsage,
  Payment,
  RoomCredential,
  TournamentResult,
  Notification,
  Wallet,
  WalletTransaction,
  OtpVerification,
  Session,
} from './types';

dotenv.config();

let client: MongoClient | null = null;
let dbInstance: Db | null = null;
let isConnected = false;

export interface MongoCollections {
  users: Collection<User>;
  userProfiles: Collection<UserProfile>;
  gameProfiles: Collection<GameProfile>;
  tournaments: Collection<Tournament>;
  tournamentRegistrations: Collection<TournamentRegistration>;
  coupons: Collection<Coupon>;
  couponUsages: Collection<CouponUsage>;
  payments: Collection<Payment>;
  roomCredentials: Collection<RoomCredential>;
  tournamentResults: Collection<TournamentResult>;
  notifications: Collection<Notification>;
  wallets: Collection<Wallet>;
  walletTransactions: Collection<WalletTransaction>;
  otpVerifications: Collection<OtpVerification>;
  sessions: Collection<Session>;
}

let collections: MongoCollections | null = null;

export async function connectToMongoDB(): Promise<{ connected: boolean; db: Db | null; collections: MongoCollections | null }> {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.log('[MongoDB] MONGODB_URI not set. Running with built-in persistent storage. (Provide MONGODB_URI in .env to connect to live MongoDB Atlas/cluster)');
    return { connected: false, db: null, collections: null };
  }

  try {
    console.log('[MongoDB] Connecting to MongoDB instance...');
    client = new MongoClient(uri, {
      maxPoolSize: 20,
      minPoolSize: 5,
      serverSelectionTimeoutMS: 5000,
    });

    await client.connect();
    const dbName = process.env.MONGODB_DB_NAME || 'arenax';
    dbInstance = client.db(dbName);
    isConnected = true;

    collections = {
      users: dbInstance.collection<User>('users'),
      userProfiles: dbInstance.collection<UserProfile>('user_profiles'),
      gameProfiles: dbInstance.collection<GameProfile>('game_profiles'),
      tournaments: dbInstance.collection<Tournament>('tournaments'),
      tournamentRegistrations: dbInstance.collection<TournamentRegistration>('tournament_registrations'),
      coupons: dbInstance.collection<Coupon>('coupons'),
      couponUsages: dbInstance.collection<CouponUsage>('coupon_usages'),
      payments: dbInstance.collection<Payment>('payments'),
      roomCredentials: dbInstance.collection<RoomCredential>('room_credentials'),
      tournamentResults: dbInstance.collection<TournamentResult>('tournament_results'),
      notifications: dbInstance.collection<Notification>('notifications'),
      wallets: dbInstance.collection<Wallet>('wallets'),
      walletTransactions: dbInstance.collection<WalletTransaction>('wallet_transactions'),
      otpVerifications: dbInstance.collection<OtpVerification>('otp_verifications'),
      sessions: dbInstance.collection<Session>('sessions'),
    };

    // Ensure essential indexes for performance and security
    await Promise.allSettled([
      collections.users.createIndex({ email: 1 }, { unique: true }),
      collections.sessions.createIndex({ token: 1 }, { unique: true }),
      collections.tournaments.createIndex({ id: 1 }, { unique: true }),
      collections.tournamentRegistrations.createIndex({ tournamentId: 1, userId: 1 }),
      collections.coupons.createIndex({ code: 1 }, { unique: true }),
      collections.otpVerifications.createIndex({ email: 1, type: 1 }),
      collections.otpVerifications.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]);

    console.log(`🍃 [MongoDB] Successfully connected to database: "${dbName}"`);
    return { connected: true, db: dbInstance, collections };
  } catch (error) {
    console.warn('[MongoDB] Connection attempt failed:', (error as Error).message);
    console.warn('[MongoDB] Using safe persistent storage fallback so server remains accessible.');
    isConnected = false;
    return { connected: false, db: null, collections: null };
  }
}

export function getMongoDb(): Db | null {
  return dbInstance;
}

export function getMongoCollections(): MongoCollections | null {
  return collections;
}

export function isMongoConnected(): boolean {
  return isConnected;
}

export async function closeMongoConnection(): Promise<void> {
  if (client) {
    await client.close();
    isConnected = false;
    console.log('[MongoDB] Connection closed.');
  }
}
