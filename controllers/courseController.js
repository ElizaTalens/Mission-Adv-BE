const { Op } = require('sequelize');
const { sequelize, Course } = require('../models');

const parseFilterParam = (rawValue) => {
  const accumulator = {};

  const addFilterValue = (field, value) => {
    if (value == null) {
      return;
    }

    const normalizedField = String(field || '').trim().toLowerCase();
    if (!normalizedField) {
      return;
    }

    const normalizedValue =
      typeof value === 'string' ? value.trim() : String(value).trim();

    if (!normalizedValue) {
      return;
    }

    if (!accumulator[normalizedField]) {
      accumulator[normalizedField] = [];
    }

    accumulator[normalizedField].push(normalizedValue);
  };

  const parseLooseString = (input) => {
    if (typeof input !== 'string') {
      return;
    }

    input
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .forEach((part) => {
        const separatorIndex = part.search(/[:=]/);

        if (separatorIndex === -1) {
          addFilterValue('category', part);
          return;
        }

        const field = part.slice(0, separatorIndex).trim();
        const value = part.slice(separatorIndex + 1).trim();

        if (!field || !value) {
          return;
        }

        addFilterValue(field, value);
      });
  };

  const handle = (input) => {
    if (input == null) {
      return;
    }

    if (Array.isArray(input)) {
      input.forEach((item) => handle(item));
      return;
    }

    if (typeof input === 'object') {
      Object.entries(input).forEach(([field, value]) => {
        if (Array.isArray(value)) {
          value.forEach((item) => addFilterValue(field, item));
        } else {
          addFilterValue(field, value);
        }
      });
      return;
    }

    parseLooseString(input);
  };

  handle(rawValue);

  return accumulator;
};

exports.getCourses = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized.' });
    }

    const { search, filter, sort, order, category } = req.query;
    const whereClauses = [];
    const filters = parseFilterParam([filter, { category }]);

    const searchTerm = typeof search === 'string' ? search.trim() : '';
    if (searchTerm) {
      const likeTerm = `%${searchTerm.toLowerCase()}%`;
      const lower = (field) =>
        sequelize.where(sequelize.fn('lower', sequelize.col(field)), {
          [Op.like]: likeTerm,
        });

      whereClauses.push({
        [Op.or]: [lower('title'), lower('description')],
      });
    }

    const categoryFilters = filters.category
      ? Array.from(
          new Set(
            filters.category
              .map((name) => name.trim().toLowerCase())
              .filter(Boolean)
          )
        )
      : [];

    if (categoryFilters.length) {
      whereClauses.push(
        sequelize.where(
          sequelize.fn('lower', sequelize.col('category')),
          {
            [Op.in]: categoryFilters,
          }
        )
      );
    }

    const options = {};

    if (whereClauses.length === 1) {
      options.where = whereClauses[0];
    } else if (whereClauses.length > 1) {
      options.where = {
        [Op.and]: whereClauses,
      };
    }

    const allowedSortFields = new Set(['title', 'price', 'createdAt', 'category']);
    const sortParam = typeof sort === 'string' ? sort.trim() : '';
    const orderParam = typeof order === 'string' ? order.trim() : '';
    let orderBy = [['createdAt', 'DESC']];

    if (sortParam) {
      let field = sortParam;
      let direction = 'ASC';

      if (field.includes(':')) {
        const [rawField, rawDirection] = field.split(':');
        field = rawField;
        direction = rawDirection;
      } else {
        const underscoreIndex = field.lastIndexOf('_');
        if (underscoreIndex > -1) {
          const maybeDirection = field.slice(underscoreIndex + 1).toLowerCase();
          if (maybeDirection === 'asc' || maybeDirection === 'desc') {
            direction = maybeDirection;
            field = field.slice(0, underscoreIndex);
          }
        }
      }

      if (field.startsWith('-') || field.startsWith('+')) {
        direction = field.startsWith('-') ? 'DESC' : 'ASC';
        field = field.slice(1);
      }

      if (orderParam) {
        direction = orderParam;
      }

      const normalizedField = field.trim();
      const normalizedDirection = direction.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

      if (allowedSortFields.has(normalizedField)) {
        orderBy = [[normalizedField, normalizedDirection]];
      }
    }

    options.order = orderBy;

    const courses = await Course.findAll(options);
    let result = courses.map((course) => course.toJSON());

    if (categoryFilters.length) {
      result = result.filter((course) =>
        categoryFilters.includes(String(course.category || '').toLowerCase())
      );
    }

    if (searchTerm) {
      const termLower = searchTerm.toLowerCase();
      result = result.filter((course) => {
        const title = String(course.title || '');
        const description = String(course.description || '');
        return (
          title.toLowerCase().includes(termLower) ||
          description.toLowerCase().includes(termLower)
        );
      });
    }

    return res.json(result);
  } catch (error) {
    console.error('[ERROR] Failed to fetch courses:', error);
    return res.status(500).json({ message: 'Failed to fetch courses.' });
  }
};

exports.getCourseById = async (req, res) => {
  const { id } = req.params;

  const course = await Course.findByPk(id);
  if (!course) {
    return res.status(404).json({ message: 'Course not found.' });
  }

  return res.json(course);
};

exports.createCourse = async (req, res) => {
  const { title, category, description, price } = req.body;

  if (!title || !category || !description || price == null) {
    return res.status(400).json({ message: 'title, category, description, and price are required.' });
  }

  const course = await Course.create({ title, category, description, price });
  return res.status(201).json(course);
};
