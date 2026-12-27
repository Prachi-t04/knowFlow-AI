import mongoose from "mongoose";
import bcrypt from "bcrypt";


const userSchema = new mongoose.Schema({
 name:{
  type:String,
  required: true,
  trim: true
 },

    email:{
        type:String,
        required:[true," email is required!"],
        unique:true,
        lowercase:true,
        trim:true
    },

  password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 8,
      select: false,
    },

    role:{
      type:String,
      enum:["admin","employee"],
      default:"employee",
    },

    themePreference:{
      type:String,
      enum:["light", "dark"],
      default:"dark"
    },
    
    isActive:{
     type:Boolean,
     default:true
    },

    tokenVersion:{
      type:Number,
      default:0
    }
},
{
    timestamps:true
}
);

//hash password before saving
userSchema.pre("save", async function() {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};



const userModel = mongoose.model("User", userSchema);

export default userModel;