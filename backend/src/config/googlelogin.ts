import passport from 'passport';
import { Strategy as GoogleStrategy, Profile } from 'passport-google-oauth20';
import User from '../models/User.model';
import { VerifyCallback } from 'passport-google-oauth20';

// Only configure Google OAuth if credentials are provided
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID as string,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
        callbackURL: process.env.GOOGLE_CALLBACK_URL as string,
      },
      async (accessToken: string, refreshToken: string, profile: Profile, done: VerifyCallback) => {
        try {
          const email = profile.emails?.[0]?.value;
          if (!email) return done(new Error('No email from Google'));

          let user = await User.findOne({ email });

          if (!user) {
            user = await User.create({
              name: profile.displayName,
              email,
              password: 'GOOGLE_AUTH',
              role: 'EMPLOYEE',
              active: true,
            });
          }

          return done(null, user as any);
        } catch (err) {
          done(err as Error);
        }
      }
    )
  );

  // Serialize user for session
  passport.serializeUser((user: any, done: (err: any, id?: string) => void) => {
    done(null, user.id);
  });

  // Deserialize user from session
  passport.deserializeUser(async (id: string, done: (err: any, user?: any) => void) => {
    try {
      const user = await User.findById(id);
      done(null, user);
    } catch (err) {
      done(err);
    }
  });
} else {
  console.log('⚠️  Google OAuth not configured - skipping (set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to enable)');
}

export default passport;
