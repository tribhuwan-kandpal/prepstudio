import { AppProvider, useApp } from './presentation/context/AppContext';
import { ExamCockpitView } from './presentation/components/ExamCockpitView';
import { FormulaCardModal } from './presentation/components/FormulaCardModal';
import { Layout } from './presentation/components/Layout';
import { LevelUpVaultView } from './presentation/components/LevelUpVaultView';
import { MistakeLoggerDrawer } from './presentation/components/MistakeLoggerDrawer';
import { OnboardingModal } from './presentation/components/OnboardingModal';
import { ProgressParentView } from './presentation/components/ProgressParentView';
import { SettingsBackupView } from './presentation/components/SettingsBackupView';
import { TodayDashboard } from './presentation/components/TodayDashboard';

function ActiveScreen() {
  const { activeTab } = useApp();
  switch (activeTab) {
    case 'cockpit':
      return <ExamCockpitView />;
    case 'vault':
      return <LevelUpVaultView />;
    case 'progress':
      return <ProgressParentView />;
    case 'settings':
      return <SettingsBackupView />;
    case 'today':
    default:
      return <TodayDashboard />;
  }
}

export default function App() {
  return (
    <AppProvider>
      <Layout>
        <ActiveScreen />
      </Layout>
      <OnboardingModal />
      <FormulaCardModal />
      <MistakeLoggerDrawer />
    </AppProvider>
  );
}
