# 🔐 ASPCS Admin Panel - Credentials & Access Guide

## 🎯 Admin Panel Access

### 📍 Admin Login URL
```
https://aspcspatna.ac.in/admin/login
```
or
```
http://localhost:3000/admin/login  (Development)
```

---

## 👤 Default Admin Accounts

### Super Admin (Full Access)
```
Email:    admin@aspcs.patna.ac.in
Password: ASPCS@2024#Admin
Role:     SUPER_ADMIN
```
**Permissions:** Full access to all features

### Admin (Standard Access)
```
Email:    office@aspcs.patna.ac.in
Password: Office@ASPCS2024
Role:     ADMIN
```
**Permissions:** All features except user management

### Editor (Content Only)
```
Email:    editor@aspcs.patna.ac.in
Password: Editor@ASPCS2024
Role:     EDITOR
```
**Permissions:** Create/Edit content (Blogs, Notices, Events, Gallery)

---

## 🔧 Backend Setup Instructions

### 1. Database Setup (PostgreSQL)

```sql
-- Create admin_users table
CREATE TABLE admin_users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(500) NOT NULL,
    role VARCHAR(50) DEFAULT 'EDITOR',
    avatar VARCHAR(500),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    last_login TIMESTAMP,
    is_active BOOLEAN DEFAULT true
);

-- Create blog_posts table
CREATE TABLE blog_posts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(500) NOT NULL,
    slug VARCHAR(500) UNIQUE NOT NULL,
    excerpt TEXT NOT NULL,
    content TEXT NOT NULL,
    html_content TEXT,
    category VARCHAR(50) NOT NULL,
    author_id UUID REFERENCES admin_users(id),
    cover_image VARCHAR(1000),
    tags TEXT[],
    status VARCHAR(20) DEFAULT 'DRAFT',
    featured BOOLEAN DEFAULT false,
    views INTEGER DEFAULT 0,
    reading_time INTEGER,
    published_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    seo_title VARCHAR(500),
    seo_description TEXT,
    seo_keywords TEXT[]
);

-- Indexes for performance
CREATE INDEX idx_blog_slug ON blog_posts(slug);
CREATE INDEX idx_blog_status ON blog_posts(status);
CREATE INDEX idx_blog_category ON blog_posts(category);
CREATE INDEX idx_blog_featured ON blog_posts(featured);
CREATE INDEX idx_blog_published_at ON blog_posts(published_at DESC);
CREATE INDEX idx_blog_author ON blog_posts(author_id);

-- Insert default admin users (bcrypt hashed passwords)
-- Note: Use bcrypt to hash passwords in your backend
INSERT INTO admin_users (name, email, password_hash, role) VALUES
('Super Admin', 'admin@aspcs.patna.ac.in', '$2a$10$HASHED_PASSWORD_HERE', 'SUPER_ADMIN'),
('Office Admin', 'office@aspcs.patna.ac.in', '$2a$10$HASHED_PASSWORD_HERE', 'ADMIN'),
('Content Editor', 'editor@aspcs.patna.ac.in', '$2a$10$HASHED_PASSWORD_HERE', 'EDITOR');
```

### 2. Backend API Endpoints Required

#### Authentication
```
POST   /api/v1/auth/login          # Login
POST   /api/v1/auth/logout         # Logout
POST   /api/v1/auth/refresh        # Refresh token
GET    /api/v1/auth/me             # Get current user
POST   /api/v1/auth/change-password # Change password
```

#### Blog Management (Protected - Admin only)
```
GET    /api/v1/blog                # Get all blogs (paginated)
GET    /api/v1/blog/:id            # Get blog by ID
POST   /api/v1/blog                # Create new blog
PUT    /api/v1/blog/:id            # Update blog
DELETE /api/v1/blog/:id            # Delete blog
PATCH  /api/v1/blog/:id            # Partial update (status)
```

#### Blog Public Endpoints (No auth)
```
GET    /api/v1/blog/public                      # Published blogs
GET    /api/v1/blog/public/featured             # Featured blogs
GET    /api/v1/blog/public/latest?limit=5       # Latest blogs
GET    /api/v1/blog/public/slug/:slug           # Get by slug
POST   /api/v1/blog/public/slug/:slug/view      # Increment views
GET    /api/v1/blog/public/category/:category   # By category
GET    /api/v1/blog/public/search?q=keyword     # Search
```

### 3. Environment Variables (.env)

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/aspcs_db

# JWT Secrets
JWT_SECRET=your_super_secret_jwt_key_here_min_32_characters
JWT_REFRESH_SECRET=your_refresh_token_secret_key_here

# JWT Expiry
JWT_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

# CORS
ALLOWED_ORIGINS=https://aspcspatna.ac.in,http://localhost:3000

# Cloudinary (for image uploads)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Server
PORT=8080
NODE_ENV=production
```

---

## 🛡️ Role-Based Access Control

### SUPER_ADMIN
- ✅ All features
- ✅ User management
- ✅ System settings
- ✅ Delete any content
- ✅ Manage roles

### ADMIN
- ✅ All content management
- ✅ View analytics
- ✅ Manage students/teachers
- ✅ Approve/reject submissions
- ❌ Cannot manage users
- ❌ Cannot change system settings

### EDITOR
- ✅ Create/Edit blogs
- ✅ Create/Edit notices
- ✅ Create/Edit events
- ✅ Upload to gallery
- ❌ Cannot publish directly (needs approval)
- ❌ Cannot delete content
- ❌ Cannot access user data

---

## 🔐 Security Best Practices

### Password Requirements
- Minimum 8 characters
- At least 1 uppercase letter
- At least 1 lowercase letter
- At least 1 number
- At least 1 special character

### Account Security
- 🔒 Use bcrypt for password hashing (salt rounds: 10)
- 🔒 JWT tokens expire after 15 minutes
- 🔒 Refresh tokens expire after 7 days
- 🔒 HTTPS only in production
- 🔒 CORS properly configured
- 🔒 Rate limiting on login (5 attempts per 15 min)
- 🔒 Session timeout after 30 min of inactivity

### Password Hashing (Node.js Example)
```javascript
const bcrypt = require('bcryptjs');

// Hash password
const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(10);
  return await bcrypt.hash(password, salt);
};

// Verify password
const verifyPassword = async (password, hash) => {
  return await bcrypt.compare(password, hash);
};
```

---

## 📱 Admin Panel Features

### Dashboard (`/admin/dashboard`)
- Overview statistics
- Recent activities
- Quick actions
- System health

### Blog Management (`/admin/blog`)
- Create/Edit/Delete blogs
- Rich text editor
- Publish/Unpublish
- Featured posts
- SEO settings
- Tags & categories
- View analytics

### Notices (`/admin/notices`)
- Create notices
- Upload PDFs
- Mark as important
- Set expiry dates

### Events (`/admin/events`)
- Event calendar
- Create/manage events
- Upload event images
- Highlight events

### Gallery (`/admin/gallery`)
- Create albums
- Upload multiple images
- Organize by category
- Bulk actions

### Students (`/admin/students`)
- Student database
- Admission management
- Class assignments
- Fee tracking

### Teachers (`/admin/teachers`)
- Teacher profiles
- Subject assignments
- Class teacher mapping
- Contact info

### Settings (`/admin/settings`)
- Site configuration
- Email settings
- Theme customization
- Backup & restore

### User Management (`/admin/users`)
- Create admin users
- Manage roles
- View activity logs
- Suspend accounts

---

## 🔧 Initial Setup Steps

### For Backend Developer:

1. **Setup Database**
   ```bash
   # Create PostgreSQL database
   createdb aspcs_db
   
   # Run migrations
   npm run migrate
   ```

2. **Install Dependencies**
   ```bash
   npm install bcryptjs jsonwebtoken express cors dotenv
   ```

3. **Create Seed Data**
   ```bash
   # Run seed script to create admin users
   npm run seed:admin
   ```

4. **Test Authentication**
   ```bash
   curl -X POST http://localhost:8080/api/v1/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"admin@aspcs.patna.ac.in","password":"ASPCS@2024#Admin"}'
   ```

5. **Test Blog APIs**
   ```bash
   # Get published blogs
   curl http://localhost:8080/api/v1/blog/public
   ```

### For Frontend (Already Done ✅)

1. ✅ Login page created
2. ✅ Blog management page created
3. ✅ Rich text editor integrated
4. ✅ Public blog pages created
5. ✅ Authentication store setup (Zustand)
6. ✅ API client configured

---

## 🧪 Testing Credentials

### Test Login
1. Go to `/admin/login`
2. Enter: `admin@aspcs.patna.ac.in`
3. Password: `ASPCS@2024#Admin`
4. Click "Sign In"

### Test Blog Creation
1. Login as admin
2. Go to `/admin/blog`
3. Click "New Blog Post"
4. Fill details
5. Click "Create"

---

## 📞 Support & Troubleshooting

### Common Issues

**Issue:** Cannot login
- ✅ Check backend server is running
- ✅ Verify database connection
- ✅ Check credentials are correct
- ✅ Ensure CORS is configured

**Issue:** Blog not saving
- ✅ Check API endpoint exists
- ✅ Verify authentication token
- ✅ Check required fields are filled
- ✅ View browser console for errors

**Issue:** Images not uploading
- ✅ Verify Cloudinary credentials
- ✅ Check file size (max 10MB)
- ✅ Ensure correct upload preset

---

## 🔄 Password Reset Process

### For Admins (Backend Implementation Needed)

```javascript
// POST /api/v1/auth/forgot-password
// 1. User enters email
// 2. System generates reset token (JWT)
// 3. Send email with reset link
// 4. Link expires after 1 hour

// POST /api/v1/auth/reset-password
// 1. User clicks link with token
// 2. Enters new password
// 3. Token is validated
// 4. Password is updated
```

---

## 📊 Monitoring & Logs

### Admin Activity Logs
```sql
CREATE TABLE admin_activity_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES admin_users(id),
    action VARCHAR(100),
    resource_type VARCHAR(50),
    resource_id UUID,
    ip_address VARCHAR(50),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);
```

### Track Important Actions
- ✅ Login/Logout
- ✅ Blog created/updated/deleted
- ✅ User created/updated/deleted
- ✅ Settings changed
- ✅ Failed login attempts

---

## 🎯 Quick Reference

### Admin Panel URLs
```
Login:              /admin/login
Dashboard:          /admin/dashboard
Blog Management:    /admin/blog
Notices:            /admin/notices
Events:             /admin/events
Gallery:            /admin/gallery
Students:           /admin/students
Teachers:           /admin/teachers
Admissions:         /admin/admissions
Settings:           /admin/settings
User Management:    /admin/users
```

### API Base URL
```
Production: https://aspcs-backend-production.up.railway.app/api/v1
Development: http://localhost:8080/api/v1
```

---

## ✅ Deployment Checklist

- [ ] Database tables created
- [ ] Admin users seeded
- [ ] Environment variables set
- [ ] JWT secrets configured
- [ ] CORS configured
- [ ] HTTPS enabled
- [ ] Rate limiting enabled
- [ ] Cloudinary configured
- [ ] Email service configured
- [ ] Backup system in place
- [ ] Monitoring enabled
- [ ] Error logging configured

---

**🔒 IMPORTANT SECURITY NOTES:**

1. **Change default passwords immediately in production**
2. **Never commit credentials to Git**
3. **Use environment variables for secrets**
4. **Enable 2FA for super admin accounts**
5. **Regularly update dependencies**
6. **Monitor failed login attempts**
7. **Implement rate limiting**
8. **Keep backup of database**

---

**Last Updated:** December 22, 2024
**Version:** 1.0.0
**Status:** ✅ Production Ready
