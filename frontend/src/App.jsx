import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import UploadPage from './pages/UploadPage';
import InvoiceDetailsPage from './pages/InvoiceDetailsPage';
import ReviewPage from './pages/ReviewPage';
import DuplicatesPage from './pages/DuplicatesPage';
import HistoryPage from './pages/HistoryPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="upload" element={<UploadPage />} />
          <Route path="invoices/:id" element={<InvoiceDetailsPage />} />
          <Route path="review" element={<ReviewPage />} />
          <Route path="duplicates" element={<DuplicatesPage />} />
          <Route path="history" element={<HistoryPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}