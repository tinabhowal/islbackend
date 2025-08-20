const mongoose = require('mongoose');
const bcrypt = require('bcrypt'); //for hashing password


let alphabetSchema = mongoose.Schema({
    Image: {type: String, required: true},
    Alphabet: {type: String, required: true},
    Description: {type: String, required: true},
});



let userSchema = mongoose.Schema({
    Username : {type: String, required: true},
    Password : {type: String, required: true},
    Email : {type: String, required: true},
    GoogleID: {type: String, required: false}, // Make GoogleID optional
    // Favorites : [{type: mongoose.Schema.Types.ObjectId, ref: 'Alphabets'}]
    Favorites : [{type: String}]
}, {timestamps: true});


userSchema.statics.hashPassword = (password) => {
    return bcrypt.hashSync(password, 10);
};

userSchema.methods.validatePassword = function(password) {
    return bcrypt.compareSync(password, this.Password);
}

let Alphabets = mongoose.model('Alphabets', alphabetSchema);
//let Alphabets = mongoose.model('Alphabets', alphabetSchema, 'alphabets');
let Users = mongoose.model('User', userSchema);

module.exports.Alphabets = Alphabets;
module.exports.Users = Users;