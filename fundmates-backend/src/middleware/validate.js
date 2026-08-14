import Joi from 'joi';

export const schemas = {
  registerUser: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    name: Joi.string().required(),
    phone: Joi.string().required(),
    role: Joi.string().valid('platform_admin', 'community_admin', 'treasurer', 'member').default('member'),
    roles: Joi.array().items(Joi.string().valid('platform_admin', 'community_admin', 'treasurer')).default([])
  }),

  loginUser: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  }),

  createLoan: Joi.object({
    amount: Joi.number().positive().required(),
    reason: Joi.string().required(),
    duration: Joi.number().positive().required(),
    guarantors: Joi.array().length(2).items(Joi.string().required()).required()
  }),

  createContribution: Joi.object({
    amount: Joi.number().positive().required(),
    month: Joi.string().pattern(/^\d{4}-\d{2}$/).required(),
    method: Joi.string().valid('cash', 'cheque', 'bank_transfer', 'digital_wallet').default('cash'),
    proofUrl: Joi.string().uri().allow('', null).optional(),
    notes: Joi.string().allow('', null).optional()
  }),

  submitLoanPayment: Joi.object({
    amount: Joi.number().positive().required(),
    paymentDate: Joi.date().optional(),
    method: Joi.string().valid('cash', 'cheque', 'bank_transfer', 'digital_wallet').default('cash'),
    proofUrl: Joi.string().uri().allow('', null).optional(),
    notes: Joi.string().allow('', null).optional()
  }),

  updateUser: Joi.object({
    name: Joi.string(),
    phone: Joi.string(),
    email: Joi.string().email(),
    preferences: Joi.object({
      emailNotifications: Joi.boolean(),
      smsNotifications: Joi.boolean(),
      language: Joi.string(),
      timezone: Joi.string()
    })
  }).min(1)
};

export const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false });
    
    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));
      return res.status(400).json({ success: false, errors });
    }

    req.validatedData = value;
    next();
  };
};
