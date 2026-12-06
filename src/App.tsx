import { AppShell } from './components/layout/AppShell';
import { useRoute } from './lib/router';
import Home from './pages/Home';
import MethodsIndex from './pages/MethodsIndex';
import About from './pages/About';
import NotFound from './pages/NotFound';
import Turbidimetry from './pages/Turbidimetry';
import Magnesium from './pages/Magnesium';
import Phosphorus from './pages/Phosphorus';
import Glucose from './pages/Glucose';
import Creatinine from './pages/Creatinine';
import Iron from './pages/Iron';
import Calcium from './pages/Calcium';
import Bilirubin from './pages/Bilirubin';
import TotalProtein from './pages/TotalProtein';
import UricAcid from './pages/UricAcid';
import Urea from './pages/Urea';
import ProteinFractionation from './pages/ProteinFractionation';
import ISE from './pages/ISE';
import BloodGas from './pages/BloodGas';
import HPLC from './pages/HPLC';
import Calibration from './pages/Calibration';
import QualityControl from './pages/QualityControl';
import Exam from './pages/Exam';
import Privacy from './pages/Privacy';

function Page({ path }: { path: string }) {
  switch (path) {
    case '/':
      return <Home />;
    case '/metodi':
      return <MethodsIndex />;
    case '/metodi/turbidimetriya':
      return <Turbidimetry />;
    case '/metodi/magnezii':
      return <Magnesium />;
    case '/metodi/fosfor':
      return <Phosphorus />;
    case '/metodi/glyukoza':
      return <Glucose />;
    case '/metodi/kreatinin':
      return <Creatinine />;
    case '/metodi/zhelyazo':
      return <Iron />;
    case '/metodi/kaltsii':
      return <Calcium />;
    case '/metodi/bilirubin':
      return <Bilirubin />;
    case '/metodi/obsht-beltak':
      return <TotalProtein />;
    case '/metodi/pikochna-kiselina':
      return <UricAcid />;
    case '/metodi/ureya':
      return <Urea />;
    case '/metodi/fraktsionirane-belteci':
      return <ProteinFractionation />;
    case '/metodi/ise':
      return <ISE />;
    case '/metodi/kravno-gazov-analiz':
      return <BloodGas />;
    case '/metodi/hplc':
      return <HPLC />;
    case '/kalibraciya':
      return <Calibration />;
    case '/kachestven-kontrol':
      return <QualityControl />;
    case '/izpit':
      return <Exam />;
    case '/za-proekta':
      return <About />;
    case '/poveritelnost':
      return <Privacy />;
    default:
      return <NotFound />;
  }
}

export default function App() {
  const route = useRoute();
  return (
    <AppShell route={route}>
      <Page path={route.path} />
    </AppShell>
  );
}
