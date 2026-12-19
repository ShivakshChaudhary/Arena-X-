import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { connectToMongoDB, getMongoCollections, isMongoConnected } from './mongodb';
import { ADMIN_EMAILS, isUserAdminEmail } from './adminList';
import type {
  DatabaseSchema,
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

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');

// Ensure directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const chosenSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, chosenSalt, 1000, 64, 'sha512').toString('hex');
  return { hash, salt: chosenSalt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  const computed = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
  return computed === hash;
}

/**
 * Clean initial production database state
 * (Zero fake registrations, zero fake player accounts, zero mock transactions)
 */
function getInitialDatabase(): DatabaseSchema {
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  const initialUsers: User[] = [];
  const initialProfiles: UserProfile[] = [];
  const initialWallets: Wallet[] = [];

  for (const email of ADMIN_EMAILS) {
    const salt = crypto.randomBytes(16).toString('hex');
    const pass = hashPassword(adminPassword, salt);
    const userId = 'user_admin_' + email.replace(/[^a-zA-Z0-9]/g, '_');
    initialUsers.push({
      id: userId,
      email,
      phone: '9876543210',
      passwordHash: pass.hash,
      salt: pass.salt,
      isVerified: true,
      role: 'admin',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    initialProfiles.push({
      userId,
      username: email.split('@')[0],
      totalEarnings: 0,
      matchesPlayed: 0,
      matchesWon: 0,
    });
    initialWallets.push({
      id: 'wal_' + userId,
      userId,
      balance: 0,
      currency: 'INR',
      updatedAt: new Date().toISOString(),
    });
  }

  const now = Date.now();
  const hours = (h: number) => new Date(now + h * 3600 * 1000).toISOString();

  // Two clean official open tournaments ready for real player registrations
  const initialTournaments: Tournament[] = [
    {
      id: 'tourn_bgmi_1',
      title: 'BGMI Pro Invitational Battle Royale',
      game: 'BGMI',
      organizer: 'Arena X Pro League',
      entryFee: 50,
      prizePool: 5000,
      firstPrize: 2500,
      perKillReward: 25,
      matchType: 'Squad',
      map: 'Erangel',
      minSlots: 10,
      maxSlots: 100,
      registeredCount: 0, // Clean: 0 registered
      registrationDeadline: hours(18),
      matchDateTime: hours(24),
      status: 'Registration Open',
      bannerImage: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80',
      rules: [
        'All players must have minimum Level 30 BGMI account.',
        'Emulators and tablets strictly prohibited (Mobile phones only).',
        'Teaming up or hacking results in permanent disqualification.',
        'Room ID and password unlock 20 minutes before match kickoff.',
        'Screenshot of final match standing must be preserved for score verification.'
      ],
      description: 'The premier Battle Royale showdown across Erangel. Top squads compete for the ₹5,000 championship prize pool and ₹25 per kill bounty.',
      prizeDistribution: [
        { position: 1, reward: 2500, percentage: 50 },
        { position: 2, reward: 1500, percentage: 30 },
        { position: 3, reward: 1000, percentage: 20 },
      ],
      createdAt: new Date().toISOString(),
    },
    {
      id: 'tourn_ff_1',
      title: 'Free Fire Rampage Squad War',
      game: 'FreeFire',
      organizer: 'Garena Arena Division',
      entryFee: 40,
      prizePool: 4000,
      firstPrize: 2000,
      perKillReward: 20,
      matchType: 'Squad',
      map: 'Bermuda',
      minSlots: 8,
      maxSlots: 48,
      registeredCount: 0, // Clean: 0 registered
      registrationDeadline: hours(12),
      matchDateTime: hours(16),
      status: 'Registration Open',
      bannerImage: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1200&q=80',
      rules: [
        'Gun attributes are turned OFF for fair esports play.',
        'No PC emulators allowed. Mobile touch devices only.',
        'Must sit in assigned slot in custom room.'
      ],
      description: 'High-octane Bermuda squad warfare with ₹4,000 in cash prizes and ₹20 kill rewards. Gun attributes disabled.',
      prizeDistribution: [
        { position: 1, reward: 2000, percentage: 50 },
        { position: 2, reward: 1200, percentage: 30 },
        { position: 3, reward: 800, percentage: 20 },
      ],
      createdAt: new Date().toISOString(),
    },
  ];

  // Official production coupons
  const initialCoupons: Coupon[] = [
    {
      id: 'coup_free100',
      code: 'FREE100',
      discountType: 'fixed',
      discountValue: 50,
      minPurchase: 0,
      maxUses: 100,
      currentUses: 0,
      validFrom: new Date().toISOString(),
      validUntil: hours(720), // 30 days
      isActive: true,
      createdBy: 'user_admin_root',
    },
    {
      id: 'coup_welcome50',
      code: 'WELCOME50',
      discountType: 'fixed',
      discountValue: 20,
      minPurchase: 40,
      maxUses: 500,
      currentUses: 0,
      validFrom: new Date().toISOString(),
      validUntil: hours(720),
      isActive: true,
      createdBy: 'user_admin_root',
    },
  ];

  return {
    users: initialUsers,
    userProfiles: initialProfiles,
    gameProfiles: [],
    tournaments: initialTournaments,
    tournamentRegistrations: [], // Clean: empty
    coupons: initialCoupons,
    couponUsages: [],
    payments: [],
    roomCredentials: [
      {
        id: 'rc_bgmi_1',
        tournamentId: 'tourn_bgmi_1',
        roomId: '8491023',
        roomPassword: 'ARENA-PRO-7',
        releaseTime: hours(23.66), // 20m before match
        matchTime: hours(24),
        isReleased: false,
        releaseNotes: 'Custom room opens 20 minutes before match kickoff. Occupy your assigned slot.',
      },
      {
        id: 'rc_ff_1',
        tournamentId: 'tourn_ff_1',
        roomId: '4920194',
        roomPassword: 'RAMPAGE-WAR-9',
        releaseTime: hours(15.66),
        matchTime: hours(16),
        isReleased: false,
        releaseNotes: 'Bermuda squad room. Emulators barred.',
      },
    ],
    tournamentResults: [],
    notifications: [],
    wallets: initialWallets,
    walletTransactions: [],
    otpVerifications: [],
    sessions: [],
  };
}

class DatabaseService {
  private data: DatabaseSchema;
  private saveTimeout: NodeJS.Timeout | null = null;
  private isInitialized = false;

  constructor() {
    this.data = this.loadFromFile();
  }

  private loadFromFile(): DatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE)) {
        const content = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(content);
        if (parsed.users && Array.isArray(parsed.tournaments)) {
          let updated = false;

          // 1. Promote any admin email to role: 'admin' and ensure isVerified: true
          for (const u of parsed.users) {
            if (isUserAdminEmail(u.email)) {
              if (u.role !== 'admin' || !u.isVerified) {
                u.role = 'admin';
                u.isVerified = true;
                updated = true;
              }
            }
          }

          // 2. Synchronize active sessions for admin accounts
          if (Array.isArray(parsed.sessions)) {
            for (const s of parsed.sessions) {
              const u = parsed.users.find((usr: User) => usr.id === s.userId);
              if (u && isUserAdminEmail(u.email) && s.role !== 'admin') {
                s.role = 'admin';
                updated = true;
              }
            }
          }

          // 3. Ensure pre-configured admin accounts exist
          const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
          for (const email of ADMIN_EMAILS) {
            const exists = parsed.users.some((u: User) => u.email.toLowerCase() === email.toLowerCase());
            if (!exists) {
              const salt = crypto.randomBytes(16).toString('hex');
              const pass = hashPassword(adminPassword, salt);
              const userId = 'user_admin_' + email.replace(/[^a-zA-Z0-9]/g, '_');
              parsed.users.push({
                id: userId,
                email,
                phone: '9876543210',
                passwordHash: pass.hash,
                salt: pass.salt,
                isVerified: true,
                role: 'admin',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              });
              if (!Array.isArray(parsed.userProfiles)) parsed.userProfiles = [];
              parsed.userProfiles.push({
                userId,
                username: email.split('@')[0],
                totalEarnings: 0,
                matchesPlayed: 0,
                matchesWon: 0,
              });
              if (!Array.isArray(parsed.wallets)) parsed.wallets = [];
              parsed.wallets.push({
                id: 'wal_' + userId,
                userId,
                balance: 0,
                currency: 'INR',
                updatedAt: new Date().toISOString(),
              });
              updated = true;
            }
          }

          if (updated) {
            this.saveToFile(parsed);
          }
          return parsed;
        }
      }
    } catch (err) {
      console.warn('[DB] Could not load database.json, initializing fresh state:', (err as Error).message);
    }
    const fresh = getInitialDatabase();
    this.saveToFile(fresh);
    return fresh;
  }

  private saveToFile(state?: DatabaseSchema): void {
    try {
      const payload = JSON.stringify(state || this.data, null, 2);
      fs.writeFileSync(DB_FILE, payload, 'utf-8');
    } catch (err) {
      console.error('[DB] Failed to save database.json:', err);
    }
  }

  public async init(): Promise<void> {
    if (this.isInitialized) return;

    // Attempt MongoDB connection if configured
    const { connected, collections } = await connectToMongoDB();

    if (connected && collections) {
      try {
        console.log('🍃 [MongoDB] Syncing collections with database...');

        // Check if tournaments exist in MongoDB
        const tournCount = await collections.tournaments.countDocuments();
        if (tournCount === 0) {
          console.log('🍃 [MongoDB] Seeding initial clean schema to MongoDB...');
          if (this.data.users.length > 0) {
            await collections.users.insertMany(this.data.users);
          }
          if (this.data.userProfiles.length > 0) {
            await collections.userProfiles.insertMany(this.data.userProfiles);
          }
          if (this.data.tournaments.length > 0) {
            await collections.tournaments.insertMany(this.data.tournaments);
          }
          if (this.data.coupons.length > 0) {
            await collections.coupons.insertMany(this.data.coupons);
          }
          if (this.data.roomCredentials.length > 0) {
            await collections.roomCredentials.insertMany(this.data.roomCredentials);
          }
        } else {
          // Load current state from MongoDB
          console.log('🍃 [MongoDB] Hydrating application cache from MongoDB collections...');
          const [
            users,
            userProfiles,
            gameProfiles,
            tournaments,
            tournamentRegistrations,
            coupons,
            couponUsages,
            payments,
            roomCredentials,
            tournamentResults,
            notifications,
            wallets,
            walletTransactions,
            otpVerifications,
            sessions,
          ] = await Promise.all([
            collections.users.find().toArray(),
            collections.userProfiles.find().toArray(),
            collections.gameProfiles.find().toArray(),
            collections.tournaments.find().toArray(),
            collections.tournamentRegistrations.find().toArray(),
            collections.coupons.find().toArray(),
            collections.couponUsages.find().toArray(),
            collections.payments.find().toArray(),
            collections.roomCredentials.find().toArray(),
            collections.tournamentResults.find().toArray(),
            collections.notifications.find().toArray(),
            collections.wallets.find().toArray(),
            collections.walletTransactions.find().toArray(),
            collections.otpVerifications.find().toArray(),
            collections.sessions.find().toArray(),
          ]);

          this.data = {
            users: users as any,
            userProfiles: userProfiles as any,
            gameProfiles: gameProfiles as any,
            tournaments: tournaments as any,
            tournamentRegistrations: tournamentRegistrations as any,
            coupons: coupons as any,
            couponUsages: couponUsages as any,
            payments: payments as any,
            roomCredentials: roomCredentials as any,
            tournamentResults: tournamentResults as any,
            notifications: notifications as any,
            wallets: wallets as any,
            walletTransactions: walletTransactions as any,
            otpVerifications: otpVerifications as any,
            sessions: sessions as any,
          };

          // Synchronize admin privileges in hydrated database and MongoDB
          for (const u of this.data.users) {
            if (isUserAdminEmail(u.email)) {
              u.role = 'admin';
              u.isVerified = true;
              try {
                await collections.users.updateOne({ email: u.email }, { $set: { role: 'admin', isVerified: true } });
              } catch (e) {
                // Ignore transient update warnings
              }
            }
          }

          const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
          for (const email of ADMIN_EMAILS) {
            const exists = this.data.users.some(u => u.email.toLowerCase() === email.toLowerCase());
            if (!exists) {
              const salt = crypto.randomBytes(16).toString('hex');
              const pass = hashPassword(adminPassword, salt);
              const userId = 'user_admin_' + email.replace(/[^a-zA-Z0-9]/g, '_');
              const newAdmUser: User = {
                id: userId,
                email,
                phone: '9876543210',
                passwordHash: pass.hash,
                salt: pass.salt,
                isVerified: true,
                role: 'admin',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              };
              this.data.users.push(newAdmUser);
              try {
                await collections.users.insertOne(newAdmUser);
              } catch (e) {
                // Ignore duplicate key if already present
              }

              const newAdmProf: UserProfile = {
                userId,
                username: email.split('@')[0],
                totalEarnings: 0,
                matchesPlayed: 0,
                matchesWon: 0,
              };
              if (!Array.isArray(this.data.userProfiles)) this.data.userProfiles = [];
              this.data.userProfiles.push(newAdmProf);
              try {
                await collections.userProfiles.insertOne(newAdmProf);
              } catch (e) {
                // Ignore
              }

              const newAdmWal: Wallet = {
                id: 'wal_' + userId,
                userId,
                balance: 0,
                currency: 'INR',
                updatedAt: new Date().toISOString(),
              };
              if (!Array.isArray(this.data.wallets)) this.data.wallets = [];
              this.data.wallets.push(newAdmWal);
              try {
                await collections.wallets.insertOne(newAdmWal);
              } catch (e) {
                // Ignore
              }
            }
          }

          // Reset any legacy wallet balances that were granted the 50 bonus
          if (Array.isArray(this.data.wallets)) {
            for (const wal of this.data.wallets) {
              if (wal.balance === 50) {
                wal.balance = 0;
                try {
                  await collections.wallets.updateOne({ id: wal.id }, { $set: { balance: 0 } });
                } catch (e) {
                  // Ignore
                }
              }
            }
          }

          this.saveToFile();
        }
      } catch (err) {
        console.error('🍃 [MongoDB] Hydration error, using local state:', err);
      }
    }

    this.isInitialized = true;
  }

  public getRaw(): DatabaseSchema {
    return this.data;
  }

  public save(): void {
    // Save to file immediately
    this.saveToFile();

    // If MongoDB is connected, push changes asynchronously
    if (isMongoConnected()) {
      this.syncToMongo().catch(err => {
        console.warn('🍃 [MongoDB] Async sync warning:', (err as Error).message);
      });
    }
  }

  private async syncToMongo(): Promise<void> {
    const cols = getMongoCollections();
    if (!cols) return;

    // Debounced sync to avoid thrashing MongoDB on burst updates
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
    }

    this.saveTimeout = setTimeout(async () => {
      try {
        const replaceCollection = async (col: any, items: any[]) => {
          if (!items || items.length === 0) {
            await col.deleteMany({});
            return;
          }
          await col.deleteMany({});
          await col.insertMany(items);
        };

        await Promise.all([
          replaceCollection(cols.users, this.data.users),
          replaceCollection(cols.userProfiles, this.data.userProfiles),
          replaceCollection(cols.gameProfiles, this.data.gameProfiles),
          replaceCollection(cols.tournaments, this.data.tournaments),
          replaceCollection(cols.tournamentRegistrations, this.data.tournamentRegistrations),
          replaceCollection(cols.coupons, this.data.coupons),
          replaceCollection(cols.couponUsages, this.data.couponUsages),
          replaceCollection(cols.payments, this.data.payments),
          replaceCollection(cols.roomCredentials, this.data.roomCredentials),
          replaceCollection(cols.tournamentResults, this.data.tournamentResults),
          replaceCollection(cols.notifications, this.data.notifications),
          replaceCollection(cols.wallets, this.data.wallets),
          replaceCollection(cols.walletTransactions, this.data.walletTransactions),
          replaceCollection(cols.otpVerifications, this.data.otpVerifications),
          replaceCollection(cols.sessions, this.data.sessions),
        ]);
      } catch (error) {
        console.warn('🍃 [MongoDB] Background sync error:', (error as Error).message);
      }
    }, 250);
  }
}

export const db = new DatabaseService();
