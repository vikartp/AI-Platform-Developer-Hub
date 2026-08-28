import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import PromptPlayground from './pages/PromptPlayground';
import Dashboard from './pages/Dashboard';
import ExecutionHistory from './pages/ExecutionHistory';

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<PromptPlayground />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/history" element={<ExecutionHistory />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;
