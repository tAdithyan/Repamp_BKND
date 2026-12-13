import mongoose from "mongoose";

const guestuserSchema = new mongoose.Schema(
  {
    guestloginid: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },

    createdAt: {
      type: Date,
      default: Date.now,
    },
    status:{
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    }
  },
  {
    timestamps: true,

    toJSON: {
      transform: (doc, ret) => {
        ret.id = ret._id.toString();

        delete ret._id;
        delete ret.__v;

        return ret;
      },
    },
  }
);

const GuestUser = mongoose.model("GuestUser", guestuserSchema);

export default GuestUser;