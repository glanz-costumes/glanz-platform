# 🚀 Vercel Deployment Guide

This guide explains how to deploy the Glanz Platform web applications to Vercel.

## 📋 Prerequisites

1. Vercel account ([vercel.com](https://vercel.com))
2. GitHub repository connected to Vercel
3. Domain names configured (optional but recommended)

## 🎯 Quick Deployment Steps

### Method 1: Vercel Dashboard (Recommended)

#### Step 1: Create Three Vercel Projects

1. Go to [vercel.com/dashboard](https://vercel.com/dashboard)
2. Click **"Add New..."** → **"Project"**
3. Import your GitHub repository
4. Create three separate projects:

   **Project 1: Web Customer**
   - **Project Name**: `glanz-customer`
   - **Root Directory**: `apps/web-customer`
   - **Framework Preset**: Next.js
   - **Build Command**: `cd ../.. && npm install && npm run build --filter=web-customer`
   - **Output Directory**: `.next`
   - **Install Command**: `cd ../.. && npm install`

   **Project 2: Web Vendor**
   - **Project Name**: `glanz-vendor`
   - **Root Directory**: `apps/web-vendor`
   - **Framework Preset**: Next.js
   - **Build Command**: `cd ../.. && npm install && npm run build --filter=web-vendor`
   - **Output Directory**: `.next`
   - **Install Command**: `cd ../.. && npm install`

   **Project 3: Web Admin**
   - **Project Name**: `glanz-admin`
   - **Root Directory**: `apps/web-admin`
   - **Framework Preset**: Next.js
   - **Build Command**: `cd ../.. && npm install && npm run build --filter=web-admin`
   - **Output Directory**: `.next`
   - **Install Command**: `cd ../.. && npm install`

#### Step 2: Configure Environment Variables

For each project, add the following environment variables in **Settings** → **Environment Variables**:

**Web Customer:**
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
NEXT_PUBLIC_APP_URL=https://customer.glanzcostumes.com
NEXT_PUBLIC_APP_NAME=Glanz Costumes
```

**Web Vendor:**
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
NEXT_PUBLIC_APP_URL=https://vendor.glanzcostumes.com
NEXT_PUBLIC_APP_NAME=Glanz Vendor Portal
```

**Web Admin:**
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
NEXT_PUBLIC_APP_URL=https://admin.glanzcostumes.com
NEXT_PUBLIC_APP_NAME=Glanz Admin Panel
```

#### Step 3: Configure Custom Domains

1. In each Vercel project, go to **Settings** → **Domains**
2. Add your custom domains:
   - Customer: `customer.glanzcostumes.com`
   - Vendor: `vendor.glanzcostumes.com`
   - Admin: `admin.glanzcostumes.com`
3. Follow Vercel's DNS instructions to configure your domain's CNAME records

#### Step 4: Deploy

1. Click **"Deploy"** for each project
2. Vercel will automatically build and deploy your applications
3. Each app will get a unique Vercel URL (e.g., `glanz-customer.vercel.app`)

### Method 2: Vercel CLI

```bash
# Install Vercel CLI globally
npm i -g vercel

# Login to Vercel
vercel login

# Deploy web-customer
cd apps/web-customer
vercel --prod

# Deploy web-vendor
cd ../web-vendor
vercel --prod

# Deploy web-admin
cd ../web-admin
vercel --prod
```

## 🔄 CI/CD Setup

### Option 1: Vercel Auto-Deploy (Easiest)

1. In each Vercel project, go to **Settings** → **Git**
2. Connect your GitHub repository
3. Select the branch to deploy (e.g., `main` or `abijith`)
4. Enable **"Auto-deploy"**
5. Every push to the selected branch will trigger a deployment

### Option 2: GitHub Actions (Advanced)

The repository includes a GitHub Actions workflow (`.github/workflows/deploy-vercel.yml`) that automatically deploys to Vercel.

**Setup GitHub Secrets:**

1. Go to your GitHub repository → **Settings** → **Secrets and variables** → **Actions**
2. Add the following secrets:

   - `VERCEL_TOKEN`: Get from [vercel.com/account/tokens](https://vercel.com/account/tokens)
   - `VERCEL_ORG_ID`: Found in Vercel project settings
   - `VERCEL_CUSTOMER_PROJECT_ID`: Found in Vercel project settings for customer app
   - `VERCEL_VENDOR_PROJECT_ID`: Found in Vercel project settings for vendor app
   - `VERCEL_ADMIN_PROJECT_ID`: Found in Vercel project settings for admin app

**How to find Project IDs:**
1. Go to your Vercel project
2. Settings → General
3. Scroll down to find "Project ID"

## 📝 Deployment Checklist

- [ ] Create three Vercel projects (customer, vendor, admin)
- [ ] Configure root directory for each project
- [ ] Set build commands for monorepo
- [ ] Add environment variables to each project
- [ ] Configure custom domains (optional)
- [ ] Enable auto-deploy from GitHub
- [ ] Test deployments
- [ ] Verify all apps are accessible

## 🔍 Troubleshooting

### Build Failures

1. **Check build logs** in Vercel dashboard
2. **Verify dependencies** are installed correctly
3. **Ensure environment variables** are set
4. **Check Next.js configuration** files

### Monorepo Issues

- Make sure **Root Directory** is set correctly in Vercel
- Verify **Build Command** includes `cd ../..` to access root
- Ensure **Install Command** runs from root directory

### Environment Variables

- All `NEXT_PUBLIC_*` variables must be set in Vercel
- Service role keys should be kept secret
- Use Vercel's environment variable management for different environments

## 🌐 Domain Configuration

### DNS Setup

For each subdomain, add a CNAME record:

```
Type: CNAME
Name: customer (or vendor, admin)
Value: cname.vercel-dns.com
TTL: Auto
```

### SSL Certificates

Vercel automatically provisions SSL certificates for all domains. No manual configuration needed.

## 📊 Monitoring

- **Vercel Analytics**: Enable in project settings
- **Error Tracking**: Check Vercel dashboard for build/deployment errors
- **Performance**: Monitor in Vercel dashboard → Analytics

## 🔐 Security Best Practices

1. ✅ Never commit `.env.local` files
2. ✅ Use Vercel's environment variable management
3. ✅ Enable Vercel's DDoS protection
4. ✅ Use strong passwords for admin accounts
5. ✅ Regularly update dependencies

## 📚 Additional Resources

- [Vercel Documentation](https://vercel.com/docs)
- [Next.js Deployment](https://nextjs.org/docs/deployment)
- [Monorepo Deployment](https://vercel.com/docs/monorepos)

