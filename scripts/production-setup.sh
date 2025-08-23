#!/bin/bash

# Production Environment Setup Script
set -e

echo "🔧 Setting up LiveCodeShare for production..."

# Create production environment file template
cat > .env.production.template << EOF
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Authentication Redirect URLs
NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL=http://localhost:3000

# Application Configuration
NODE_ENV=production
NEXT_TELEMETRY_DISABLED=1

# Redis Configuration (if using external Redis)
REDIS_URL=redis://redis:6379

# Security (generate strong secrets)
NEXTAUTH_SECRET=your_nextauth_secret_here
NEXTAUTH_URL=https://your-domain.com
EOF

echo "📋 Created .env.production.template"
echo "📝 Please copy this to .env.production and fill in your actual values"

# Create SSL directory for nginx
mkdir -p ssl
echo "🔒 Created SSL directory for certificates"

# Set executable permissions on scripts
chmod +x scripts/deploy.sh
chmod +x scripts/production-setup.sh

echo "✅ Production setup complete!"
echo ""
echo "Next steps:"
echo "1. Copy .env.production.template to .env.production"
echo "2. Fill in your Supabase and other configuration values"
echo "3. Add SSL certificates to the ssl/ directory (optional)"
echo "4. Run ./scripts/deploy.sh to start the application"
