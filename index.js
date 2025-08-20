const dotenv = require('dotenv');
const express = require('express');
const {v4 : uuidv4} = require('uuid');
const mongoose = require('mongoose');
const Models = require('./models');
const cors = require('cors');

// import aws from 'aws-sdk';
// import fileUpload from 'express-fileupload';

dotenv.config();


const app = express();
app.use(express.json());
// app.use(fileUpload());
//app.use(cors());


const corsOptions = {
  origin: ['http://localhost:5173', 'http://localhost:3000'], // specify the allowed origin
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE', // specify the allowed methods
  credentials: true, // enable credentials (cookies, authorization headers, etc.)
  optionsSuccessStatus: 204, // for preflight requests
};

app.use(cors(corsOptions));


const Alphabets = Models.Alphabets;
const Users = Models.Users;

let auth = require('./auth')(app); //note the app argument you're passing here. This ensures that Express is available in your “auth.js” file as well.
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const passport = require('passport');
require('./passport');


//mongoose.connect('mongodb://localhost:27017/signlanguage', { useNewUrlParser: true, useUnifiedTopology: true });
mongoose.connect(process.env.mongouri, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => {
    console.log('Connected to MongoDB', mongoose.connection.db.databaseName);
  })
  .catch((error) => {
    console.error('Error connecting to MongoDB:', error);
  });




const PORT = 3000;


//s3 bucket 

// aws.config.update({
//   accessKeyId: process.env.AWS_ACCESS_KEY_ID,
//   secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
//   region: process.env.AWS_REGION,
// })

//const s3 = new aws.S3();










//home
app.get('/',  (req,res) => {
   res.send('Welcome to ISL')
})


//Get all the alphabets
app.get('/alphabets', passport.authenticate('jwt', {session: false}), 
async(req,res) => {
    await Alphabets.find()
    .then((alphabets) => {
      console.log('Alphabets:', alphabets);
        res.status(201).json(alphabets);
    })
    .catch((error) => {
        console.error('Error',error);
        res.status(500).send('Error:' + error);
    });
});



//GET a user by username
app.get('users/:Username', passport.authenticate('jwt', {session: false}), async (req, res) => {
  await Users.findOne({Users: req.params.Username})
  .then((user) => {
    res.status(201).json(user);
  })
  .catch((error) => {
    console.error(error);
    res.status(500).send('Error:' + error)
  })
})





//Add a user
/* We’ll expect JSON in this format
{
  ID: Integer,
  Username: String,
  Password: String,
  Email: String,
  Birthday: Date
}*/
app.post('/users',  async(req,res) => {
  let hashedPassword = Users.hashPassword(req.body.Password);
  await Users.findOne({Username: req.body.Username})
  .then((user) => {
    if(user){
      return res.status(400).send(req.body.Username + 'already exists');
    }else{
      Users.create({
        Username: req.body.Username,
        Password: hashedPassword,
        Email: req.body.Email,
        Birthday: req.body.Birthday
      })
      .then((user) => {res.status(201).json(user)})
      .catch((error) => {
        console.error(error);
        res.status(500).send('Error:', error)
      })
    }
  })
  .catch((error) => {
    console.error(error);
    res.status(500).send('Error:', error)
  })
});

// Update a user's info, by username
/* We’ll expect JSON in this format
{
  Username: String,
  (required)
  Password: String,
  (required)
  Email: String,
  (required)
  Birthday: Date
}*/

app.put('/users/:Username', passport.authenticate('jwt', {session: false}), async (req,res) => {
  await Users.findOneAndUpdate(
    {Username: req.params.Username},
    {$set: {
      Username: req.body.Username,
      Password: req.body.Password,
      Email: req.body.Email,
      Birthday: req.body.Birthday
    }},
    {new:true})
    .then((updatedUser) => {res.json(updatedUser)})
    .catch((error) => {
      console.error(error);
      res.status(500).send('Error:', error)
    })
})

//Add an alphabet to the user's fav
app.post('/users/:Username/alphabets/:AlphabetName', passport.authenticate('jwt',{session: false}), async (req,res) => {
  await Users.findOneAndUpdate(
    {Username: req.params.Username},
    // {$push :{
    //   Favorites: req.params.AlphabetName
    // }},
    {$addToSet:{Favorites: req.params.AlphabetName} },
    {new:true})
    .then((updatedUser) => {
         res.json(updatedUser)
    })
    .catch((error) => {
      console.error(error);
      res.status(500).send('Error:', error)
    })
})

//Delete a user
app.delete('/users/:Username', passport.authenticate('jwt', {session: false}), async (req,res) => {
  await Users.findOneAndDelete(
    {Username: req.params.Username})
    .then((user) => {
      if(!user){
        res.status(400).send(req.params.Username + 'was not found')
      }else{
        res.status(200).send(req.params.Username + 'has been deleted')
      }
    })
    .catch((error) => {
      console.error(error);
      res.status(500).send('Error:', error)
    })
})










//Get an alphabet by name
app.get('/alphabets/:AlphabetName', passport.authenticate('jwt', {session: false}), async (req,res) => {
    await Alphabets.findOne({Alphabet: req.params.AlphabetName})
    .then((alphabet) => {
        res.status(201).json(alphabet);
    })
    .catch((error) => {
        console.error('Error', error);
        res.status(500).send('Error:' + error);
    })
})

//adding an alphabet to favorites
app.post('/users/:Username/alphabets/:AlphabetName', passport.authenticate('jwt', {session:false}), async (req,res) => {
  await Users.findOneAndUpdate(
    {Username: req.params.Username},
    {$addToSet: {Favorites: req.params.AlphabetName}},
    {new: true}
    )
    .then((updatedUser) => {
      res.status(201).json(updatedUser)
    })
    .catch((error) => {
      console.error(error);
      res.status(500).send('Error:', error)
    })
})

//deleting an alphabet from favorites
app.delete('/users/:Username/alphabets/:AlphabetName', passport.authenticate('jwt', {session: false}), async (req,res) => {
    await Users.findOneAndUpdate(
      {Username: req.params.Username},
      {$pull : {Favorites: req.params.AlphabetName}},
      {new :true}
      )
      .then((updatedUser) =>{
        res.json(updatedUser)
      })
      .catch((error) => {
        console.error(error);
        res.status(500).send('Error:', error)
      })
});

app.get('/logout', (req, res) => {
  // req.logout(); // Logout the user.
  res.status(200).json({ message: 'Logout successful' });
  res.redirect('/'); // Redirect to the home page or any other route.
});


app.listen(PORT, () => {
console.log(`App is listening at ${PORT}.`)
})

// mongodb atlas
// Username - chikighosh80
// Password - signlanguage5