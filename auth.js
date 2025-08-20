const jwtSecret = 'your_jwt_secret'; // This has to be the same key used in the JWTStrategy

const jwt = require('jsonwebtoken'),
passport = require('passport');

require('./passport'); // Your local passport file

const GoogleStrategy = require('passport-google-oauth20').Strategy;


let generateJWTToken = (user) => {
  return jwt.sign(user, jwtSecret, {
    subject: user.Username, // This is the username you’re encoding in the JWT
    expiresIn: '7d', // This specifies that the token will expire in 7 days
    algorithm: 'HS256' // This is the algorithm used to “sign” or encode the values of the JWT
  });
}


module.exports = (router) => { 
    
  // Google OAuth 2.0 login
  router.get('/auth/google', passport.authenticate('google',{ scope:
    [ 'email', 'profile' ] }, { session: false }));


 
  //Google OAuth 2.0 callback
  router.get('/auth/google/callback', passport.authenticate('google', { session: false }), (req, res) => {
    // Upon successful Google OAuth 2.0 authentication, generate and send a JWT token
    const token = generateJWTToken(req.user.toJSON());
    console.log('user from google:', req.user, 'token from google:', token )
    //res.json({ user: req.user, token: token });
    //res.set('Authorization', `Bearer ${token}`);
    //res.setHeader('Authorization', `Bearer ${token}`);
    const responseBody = {
      user: req.user,
      token: token,
    };
    res.redirect(`http://localhost:5173/alphabets?token=${token}&user=${JSON.stringify(req.user.toJSON())}`);
    res.status(200).json(responseBody);

    // res.set('User', JSON.stringify(req.user));
    //res.status(200).json({ user: req.user, token: token });
   
  });


 


    router.post('/login', (req,res) => {
        passport.authenticate('local', {session:false}, (error, user, info) => {
            if(error || !user){
                return res.status(400).json({
                    message: 'Something is not right',
                    user: user
                });
            }
            req.login(user, {session:false}, (error) => {
                if(error){
                    res.send(error);
                }
                let token = generateJWTToken(user.toJSON());
                return res.json({user:user, token:token})
            });
        })(req,res);
    });




}