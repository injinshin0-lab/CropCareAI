import { Navigate, createBrowserRouter } from 'react-router-dom';
import { AppLayout } from '@/shared/layouts/AppLayout';
import { AdminLayout } from '@/shared/layouts/AdminLayout';
import { AuthGuard } from '@/shared/guards/AuthGuard';
import { GuestGuard } from '@/shared/guards/GuestGuard';
import { AdminGuard } from '@/shared/guards/AdminGuard';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { SignupPage } from '@/pages/SignupPage';
import { DiagnosisCreatePage } from '@/pages/DiagnosisCreatePage';
import { DiagnosisDetailPage } from '@/pages/DiagnosisDetailPage';
import { HistoryPage } from '@/pages/HistoryPage';
import { KnowledgeDocumentDetailPage } from '@/pages/KnowledgeDocumentDetailPage';
import { MyPage } from '@/pages/MyPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminDocsPage } from '@/pages/admin/AdminDocsPage';
import { AdminDocImportPage } from '@/pages/admin/AdminDocImportPage';
import { AdminDocEditPage } from '@/pages/admin/AdminDocEditPage';
import { AdminDiagnosesPage } from '@/pages/admin/AdminDiagnosesPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      {
        element: <GuestGuard />,
        children: [
          { path: 'login', element: <LoginPage /> },
          { path: 'signup', element: <SignupPage /> },
        ],
      },
      {
        element: <AuthGuard />,
        children: [
          { path: 'diagnosis', element: <DiagnosisCreatePage /> },
          { path: 'diagnosis/:id', element: <DiagnosisDetailPage /> },
          { path: 'knowledge-docs/:id', element: <KnowledgeDocumentDetailPage /> },
          { path: 'history', element: <HistoryPage /> },
          { path: 'mypage', element: <MyPage /> },
        ],
      },
      {
        path: 'admin',
        element: <AdminGuard />,
        children: [
          {
            element: <AdminLayout />,
            children: [
              { index: true, element: <AdminDashboardPage /> },
              { path: 'docs', element: <AdminDocsPage /> },
              { path: 'docs/import', element: <AdminDocImportPage /> },
              { path: 'docs/new', element: <Navigate to="/admin/docs/import" replace /> },
              { path: 'docs/:id/edit', element: <AdminDocEditPage /> },
              { path: 'diagnoses', element: <AdminDiagnosesPage /> },
            ],
          },
        ],
      },
    ],
  },
]);
