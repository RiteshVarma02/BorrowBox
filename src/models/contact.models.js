import mongoose, { Schema } from "mongoose";

const contactSchema = new Schema(
    {
        user: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        name: {
            type: String,
            required: true,
            trim: true,
        },
        email: {
            type: String,
            trim: true,
            lowercase: true,
        },
        phone: {
            type: String,
        },
        notes: {
            type: String,
        },
    },
    {
        timestamps: true,
    },
);

contactSchema.index({ user: 1, name: 1 });

export const Contact = mongoose.model("Contact", contactSchema);
