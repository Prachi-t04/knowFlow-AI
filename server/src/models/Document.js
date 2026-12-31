import mongoose from "mongoose";

const documentSchema = new mongoose.Schema({
    uploadedBy:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },

    originalName:{
        type:String,
        trim:true,
        required:true
    },

    fileUrl:{
        type:String,
        trim:true
    },

    cloudinaryPublicId:{
      type:String,
      required:true
    },

    fileSize:{
        type:Number,
        required:true
    },
   
    totalPages:{
        type:Number
    },

    status:{
        type:String,
        enum:["uploaded","processing","processed","failed"],
        required:true,
        default:"uploaded"
    },
    
    chunkCount:{
        type:Number,
        default:0
    },

    errorMessage:{
      type:String,
      default:null
    }
},{
    timestamps:true
});

const documentModel = mongoose.model("Document",documentSchema);
export default documentModel;