import { body } from 'express-validator';
import Category from '../models/Category.js';
import { catchAsync } from '../utils/AppError.js';

export const getCategories = catchAsync(async (req, res) => {
  const filter = req.query.all === 'true' ? {} : { isActive: true };
  const categories = await Category.find(filter).sort('name');
  res.status(200).json({ success: true, data: categories });
});

export const getCategory = catchAsync(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    return res.status(404).json({ success: false, message: 'Category not found' });
  }
  res.status(200).json({ success: true, category });
});

export const categoryValidation = [
  body('name').trim().notEmpty().withMessage('Category name is required'),
];
