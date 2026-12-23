
import mongoose from 'mongoose';

const shipfeeModel = new mongoose.Schema({
    state: {
        type: String,
        required: true
    },
    district: {
        type: String,
        default: ""
    },
    productdeliveryfee: {
        type: Number,
        required: true
    },
    combodeliveryfee: {
        type: Number,
        required: true
    },
    above500_deliveryfee: {
        type: Number,
        required: true
    },
    above_1kg_deliveryfee: {
        type: Number,
        required: false
    },
    created_at: { type: Date },

}, { timestamps: true });

export const shipfeeModelSchema = mongoose.model('Shipfee', shipfeeModel);
