# Quick Start Guide

## Your Dashboard is Running! 🎉

### Access URLs

- **Frontend Dashboard**: http://localhost:5173
- **Backend API**: http://localhost:3001

### Current Status

✅ Backend server running on port 3001
✅ Frontend dev server running on port 5173
✅ All 8 widgets scaffolded and ready
✅ CSV upload working
✅ Code pushed to GitHub

### How to Use

1. **Open the dashboard** in your browser: http://localhost:5173
2. **Upload CSV** - Drag and drop [sample-customers.csv](./sample-customers.csv) or your own CSV file
3. **View Analytics** - The dashboard will display customer data across 8 widgets
4. **Refresh Data** - Click the "Refresh Data" button to reload

### Next Steps: Customizing Widgets

All 8 widgets are located in `frontend/src/components/widgets/`:

1. **CustomerCountWidget.jsx** - Already functional (shows total count)
2. **RevenueWidget.jsx** - Ready for customization
3. **RegionDistributionWidget.jsx** - Ready for customization
4. **GrowthTrendWidget.jsx** - Ready for customization
5. **TopCustomersWidget.jsx** - Ready for customization
6. **CustomerSegmentationWidget.jsx** - Ready for customization
7. **RecentActivityWidget.jsx** - Ready for customization
8. **CustomMetricWidget.jsx** - Ready for customization

### Stopping the Servers

Press `Ctrl+C` in the terminal windows where the servers are running.

### Restarting

**Terminal 1 (Backend):**
```bash
cd /Users/smb/coderabbit-customer-dashboard/backend
npm start
```

**Terminal 2 (Frontend):**
```bash
cd /Users/smb/coderabbit-customer-dashboard/frontend
npm run dev
```

### Important Reminders

⚠️ **Data is in-memory** - You'll need to re-upload your CSV after restarting the backend
🔒 **Localhost only** - This runs on your machine only, not accessible from outside
📊 **Ready to customize** - Tell me which widget you want to work on first!

---

## Repository

GitHub: https://github.com/smb060606/coderabbit-customer-dashboard
