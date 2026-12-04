import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { MainLayout } from './core/layout/MainLayout';
import { DashboardPage } from './features/dashboard/pages/DashboardPage';
import { ProductsPage } from './features/products/pages/ProductsPage';
import { VendorsPage } from './features/vendors/pages/VendorsPage';
import { CurrenciesPage } from './features/currencies/pages/CurrenciesPage';
import { B2BImportPage } from './features/b2b/pages/B2BImportPage';
import { QuotesPage } from './features/quotes/pages/QuotesPage';
import { AlertsPage } from './features/alerts/pages/AlertsPage';
import { ThemeProvider } from './core/theme/ThemeContext';
import './index.css';

function App() {
  return (
    <ThemeProvider>
      <Router>
        <Routes>
          <Route path="/" element={<MainLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="quotes" element={<QuotesPage />} />
            <Route path="alerts" element={<AlertsPage />} />
            <Route path="vendors" element={<VendorsPage />} />
            <Route path="currencies" element={<CurrenciesPage />} />
            <Route path="b2b" element={<B2BImportPage />} />
          </Route>
        </Routes>
      </Router>
    </ThemeProvider>
  );
}

export default App;
