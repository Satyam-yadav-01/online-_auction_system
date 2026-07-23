export const getPagination = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 12));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

export const paginateResponse = (data, total, page, limit) => ({
  success: true,
  data,
  pagination: {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    hasNextPage: page * limit < total,
    hasPrevPage: page > 1,
  },
});

export const buildSort = (sortQuery, defaultSort = '-createdAt') => {
  if (!sortQuery) return defaultSort;

  const sortMap = {
    newest: '-createdAt',
    oldest: 'createdAt',
    price_asc: 'currentPrice',
    price_desc: '-currentPrice',
    ending_soon: 'endTime',
    most_bids: '-totalBids',
    title_asc: 'title',
    title_desc: '-title',
  };

  return sortMap[sortQuery] || defaultSort;
};

export const buildAuctionFilter = (query) => {
  const filter = {};

  if (query.status) {
    filter.status = query.status;
  } else if (!query.seller) {
    filter.status = { $in: ['active', 'scheduled'] };
  }

  if (query.category) filter.category = query.category;
  if (query.seller) filter.seller = query.seller;

  if (query.minPrice || query.maxPrice) {
    filter.currentPrice = {};
    if (query.minPrice) filter.currentPrice.$gte = parseFloat(query.minPrice);
    if (query.maxPrice) filter.currentPrice.$lte = parseFloat(query.maxPrice);
  }

  if (query.condition) filter.condition = query.condition;
  if (query.isFeatured === 'true') filter.isFeatured = true;

  if (query.search) {
    filter.$text = { $search: query.search };
  }

  return filter;
};
