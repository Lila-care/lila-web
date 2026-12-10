import { lazy, Suspense } from "react";
import { Route, Switch } from "wouter";

import "./App.css";
import Terms from "./Terms";
import DeleteAccountPage from "./DeleteAccount";
import DashboardPage from "./Admin/DashboardPage";
import AttentionPage from "./Admin/AttentionPage";
import UsersPage from "./Admin/UsersPage";
import ReportsPage from "./Admin/ReportsPage";
import ConversationsPage from "./Admin/ConversationsPage";
import Login from "./Admin/Login";
import ChangePassword from "./Admin/ChangePassword";
import AuthCallback from "./Admin/AuthCallback";
import FormsPage from "./Admin/FormsPage";
import PlansPage from "./Admin/PlansPage";
import NotificationsPage from "./Admin/NotificationsPage";
import ContentPage from "./Admin/ContentPage";
import ArticleDetailPage from "./Admin/ArticleDetailPage";
import ChatPage from "./Chat/ChatPage";
import UserLogin from "./UserLogin";
import ProtectedRoute from "./auth/ProtectedRoute";
import { ADMIN_ATTENTION_PATH } from "./lib/adminRoles";
import { AuthProvider } from "./auth/AuthContext";
import HoyPage from "./Hoy";
import CalendarioPage from "./Calendario";
import AprendePage from "./Aprende";
import PerfilPage from "./Perfil";
import PrivacidadPage from "./Perfil/Privacidad";
import LandingPage from "./Landing";
import AndroidInvitePage from "./Landing/AndroidInvite/AndroidInvitePage";
import FeedbackPage from "./EmailCampaign/FeedbackPage";
import UnsubscribePage from "./EmailCampaign/UnsubscribePage";

// Dev-only component catalog (KAN-220): the dynamic import sits behind `import.meta.env.DEV`
// so the page is not part of the production bundle.
const ComponentCatalogPage = import.meta.env.DEV
  ? lazy(() => import("./Admin/ComponentCatalogPage"))
  : null;

const App = () => {
  return (
    <AuthProvider>
      <Switch>
        <Route path="/" component={LandingPage} />
        <Route path="/android" component={AndroidInvitePage} />
        <Route path="/terms" component={Terms} />
        <Route path="/eliminar-cuenta" component={DeleteAccountPage} />
        <Route
          path="/admin/dashboard"
          component={() => (
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          )}
        />
        <Route
          path={ADMIN_ATTENTION_PATH}
          component={() => (
            <ProtectedRoute>
              <AttentionPage />
            </ProtectedRoute>
          )}
        />
        <Route path="/admin/change-password" component={ChangePassword} />
        <Route
          path="/admin/users"
          component={() => (
            <ProtectedRoute>
              <UsersPage />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/admin/reports"
          component={() => (
            <ProtectedRoute>
              <ReportsPage />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/admin/conversations"
          component={() => (
            <ProtectedRoute>
              <ConversationsPage />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/admin/forms"
          component={() => (
            <ProtectedRoute>
              <FormsPage />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/admin/plans"
          component={() => (
            <ProtectedRoute>
              <PlansPage />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/admin/notifications"
          component={() => (
            <ProtectedRoute>
              <NotificationsPage />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/admin/content/:id"
          component={() => (
            <ProtectedRoute allowMedicalReviewer>
              <ArticleDetailPage />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/admin/content"
          component={() => (
            <ProtectedRoute allowMedicalReviewer>
              <ContentPage />
            </ProtectedRoute>
          )}
        />
        {ComponentCatalogPage && (
          <Route path="/admin/componentes">
            <Suspense fallback={null}>
              <ComponentCatalogPage />
            </Suspense>
          </Route>
        )}
        <Route path="/admin" component={Login} />
        <Route path="/auth/callback" component={AuthCallback} />
        <Route path="/hoy" component={HoyPage} />
        <Route path="/chat" component={ChatPage} />
        <Route path="/calendario" component={CalendarioPage} />
        <Route path="/aprende" component={AprendePage} />
        <Route path="/perfil/privacidad" component={PrivacidadPage} />
        <Route path="/perfil" component={PerfilPage} />
        <Route path="/login" component={UserLogin} />
        <Route path="/feedback" component={FeedbackPage} />
        <Route path="/baja" component={UnsubscribePage} />
      </Switch>
    </AuthProvider>
  );
};

export default App;
