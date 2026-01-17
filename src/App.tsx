import { Header } from "./components/layout/Header";
import { ScheduleView } from "./components/schedule/ScheduleView";
import { TodoList } from "./components/todo/TodoList";

function App() {
  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <Header />
      <main className="flex flex-1 gap-6 p-6 overflow-hidden">
        <div className="w-1/2 h-full">
          <ScheduleView />
        </div>
        <div className="w-1/2 h-full">
          <TodoList />
        </div>
      </main>
    </div>
  );
}

export default App;
