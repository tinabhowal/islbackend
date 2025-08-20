const passport = require('passport'),
  LocalStrategy = require('passport-local').Strategy,
  Models = require('./models'),
  passportJWT = require('passport-jwt'),
  GoogleStrategy = require('passport-google-oauth20').Strategy;

const dotenv = require('dotenv');

let Users = Models.Users,
  JWTStrategy = passportJWT.Strategy,
  ExtractJWT = passportJWT.ExtractJwt;

dotenv.config();

passport.use(
  'google',
  new GoogleStrategy(
    {
      clientID: process.env.GoogleclientID,
      clientSecret: process.env.GoogleclientSecret,
      callbackURL: 'http://localhost:3000/auth/google/callback',
      scope: ['profile', 'email']
    },
    async (accessToken, refreshToken, profile, done) => {
      console.log('Google Profile:', profile);
      try {
        const existingUser = await Users.findOne({ 'Email': profile.emails[0].value });

        if (existingUser) {
          console.log('Existing User:', existingUser);
          return done(null, existingUser);
        } else {
          const newUser = new Users({
            Username: profile.displayName || profile.emails[0].value,
            Email: profile.emails[0].value,
            Password: Users.hashPassword(profile.id),
            Birthday: profile._json.birthday,
            // Consider adding GoogleID to your user schema if needed
            GoogleID: profile.id,
          });

          const savedUser = await newUser.save();
          console.log('New User:', newUser);
          return done(null, savedUser);
        }
      } catch (error) {
        return done(error, null);
      }
    }
  )
);



passport.use(
  new LocalStrategy(
    {
      usernameField: 'Username',
      passwordField: 'Password',
    },
    async (username, password, callback) => {
      console.log(`${username} ${password}`);
      await Users.findOne({ Username: username })
        .then((user) => {
          if (!user) {
            console.log('incorrect username');
            return callback(null, false, {
              message: 'Incorrect username or password.',
            });
          }
          console.log('finished');

          return callback(null, user);

        })
        .catch((error) => {

          console.log(error);
          return callback(error);

        })
    }
  )
);


passport.use(new JWTStrategy({
  jwtFromRequest: ExtractJWT.fromAuthHeaderAsBearerToken(),
  secretOrKey: 'your_jwt_secret'
}, async (jwtPayload, callback) => {
  return await Users.findById(jwtPayload._id)
    .then((user) => {
      return callback(null, user);
    })
    .catch((error) => {
      return callback(error)
    });
}));









// Example usage of findById
// const userId = '123456789012345678901234'; // Replace with a real ObjectId
// User.findById(userId, (err, user) => {
//   if (err) {
//     console.error(err);
//   } else {
//     console.log(user);
//   }
// });


// return callback(null, false, { message: 'Incorrect username or password.' });:

// If no user is found, it calls the callback function to communicate the authentication failure.
// The first argument (null) is typically reserved for an error in the callback convention. Since there is no error (aside from the fact that the user wasn't found, which is not considered a technical error), null is passed.
// The second argument (false) indicates that the authentication was not successful. This is a common convention in Passport where the second parameter is a boolean indicating success or failure.
// The third argument is an object containing additional information about the failure, such as a descriptive message ('Incorrect username or password.').
// So, this block is essentially saying, "If no user is found, log an error message, and notify Passport that the authentication was unsuccessful by calling the callback with appropriate parameters." The callback is structured this way to conform to the Passport authentication strategy convention, where the second parameter indicates success or failure. In this case, passing false as the second parameter indicates that the authentication failed.



// Authorised JavaScript origins
// For use with requests from a browser
// URIs 1
// https://your-vercel-app-name.vercel.app

// Authorised redirect URIs
// For use with requests from a web server
// URIs 1
// https://your-vercel-app-name.vercel.app/callback
