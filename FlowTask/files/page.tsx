"use client"

import { useState, useEffect } from "react"
import {
  Plus,
  Play,
  Pause,
  RotateCcw,
  Eye,
  EyeOff,
  CheckCircle2,
  Circle,
  Clock,
  Zap,
  AlertCircle,
  Minus,
  Scissors,
  Pin,
  PinOff,
  Trash2,
  Edit3,
  Archive,
  ArchiveRestore,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"

interface Task {
  id: string
  title: string
  description?: string
  priority: "high" | "medium" | "low"
  completed: boolean
  pinned: boolean
  subtasks?: Task[]
  isParent?: boolean
  deletedAt?: Date
}

interface PomodoroState {
  minutes: number
  seconds: number
  isActive: boolean
  isBreak: boolean
  cycle: number
}

interface DivisionData {
  parts: number
  baseName: string
  customNames: string[]
}

export default function TDAHOrganizer() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [trashedTasks, setTrashedTasks] = useState<Task[]>([])
  const [focusMode, setFocusMode] = useState(false)
  const [focusTaskId, setFocusTaskId] = useState<string | null>(null)
  const [showCompleted, setShowCompleted] = useState(false)
  const [isTrashOpen, setIsTrashOpen] = useState(false)
  const [newTask, setNewTask] = useState({ title: "", description: "", priority: "medium" as const })
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isDivisionDialogOpen, setIsDivisionDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [taskToSplit, setTaskToSplit] = useState<string | null>(null)
  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null)
  const [editTask, setEditTask] = useState({ title: "", description: "", priority: "medium" as const })
  const [divisionData, setDivisionData] = useState<DivisionData>({ parts: 3, baseName: "", customNames: [] })
  const [completedAnimation, setCompletedAnimation] = useState<string | null>(null)

  const [pomodoro, setPomodoro] = useState<PomodoroState>({
    minutes: 25,
    seconds: 0,
    isActive: false,
    isBreak: false,
    cycle: 1,
  })

  useEffect(() => {
    const savedTasks = localStorage.getItem("flowtask_tasks")
    const savedTrash = localStorage.getItem("flowtask_trash")

    if (savedTasks) {
      setTasks(JSON.parse(savedTasks))
    }
    if (savedTrash) {
      setTrashedTasks(JSON.parse(savedTrash))
    }
  }, [])

  useEffect(() => {
    localStorage.setItem("flowtask_tasks", JSON.stringify(tasks))
  }, [tasks])

  useEffect(() => {
    localStorage.setItem("flowtask_trash", JSON.stringify(trashedTasks))
  }, [trashedTasks])

  // Sound Effects
  const playSound = (frequency: number, duration: number, type: "sine" | "square" | "triangle" = "sine") => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()

      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)

      oscillator.frequency.value = frequency
      oscillator.type = type

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration)

      oscillator.start(audioContext.currentTime)
      oscillator.stop(audioContext.currentTime + duration)
    } catch (error) {
      console.log("Audio not supported")
    }
  }

  const playCompletionSound = () => {
    setTimeout(() => playSound(523, 0.2), 0)
    setTimeout(() => playSound(659, 0.2), 100)
    setTimeout(() => playSound(784, 0.3), 200)
  }

  const playActionSound = () => {
    playSound(800, 0.1, "square")
  }

  const playDeleteSound = () => {
    setTimeout(() => playSound(400, 0.15), 0)
    setTimeout(() => playSound(300, 0.15), 100)
  }

  // Pomodoro Effect
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null

    if (pomodoro.isActive) {
      interval = setInterval(() => {
        setPomodoro((prev) => {
          if (prev.seconds === 0) {
            if (prev.minutes === 0) {
              playCompletionSound()
              const newIsBreak = !prev.isBreak
              const newCycle = newIsBreak ? prev.cycle : prev.cycle + 1
              return {
                minutes: newIsBreak ? 5 : 25,
                seconds: 0,
                isActive: false,
                isBreak: newIsBreak,
                cycle: newCycle,
              }
            }
            return { ...prev, minutes: prev.minutes - 1, seconds: 59 }
          }
          return { ...prev, seconds: prev.seconds - 1 }
        })
      }, 1000)
    }

    return () => {
      if (interval) clearInterval(interval)
    }
  }, [pomodoro.isActive])

  const togglePomodoro = () => {
    playActionSound()
    setPomodoro((prev) => ({ ...prev, isActive: !prev.isActive }))
  }

  const resetPomodoro = () => {
    playActionSound()
    setPomodoro({
      minutes: 25,
      seconds: 0,
      isActive: false,
      isBreak: false,
      cycle: 1,
    })
  }

  const addTask = () => {
    if (!newTask.title.trim()) return

    playActionSound()
    const task: Task = {
      id: Date.now().toString(),
      title: newTask.title,
      description: newTask.description,
      priority: newTask.priority,
      completed: false,
      pinned: false,
    }

    setTasks((prev) => [...prev, task])
    setNewTask({ title: "", description: "", priority: "medium" })
    setIsDialogOpen(false)
  }

  const openEditDialog = (task: Task) => {
    playActionSound()
    setTaskToEdit(task)
    setEditTask({
      title: task.title,
      description: task.description || "",
      priority: task.priority,
    })
    setIsEditDialogOpen(true)
  }

  const saveEditTask = () => {
    if (!taskToEdit || !editTask.title.trim()) return

    playActionSound()
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskToEdit.id
          ? { ...task, title: editTask.title, description: editTask.description, priority: editTask.priority }
          : task,
      ),
    )

    setIsEditDialogOpen(false)
    setTaskToEdit(null)
    setEditTask({ title: "", description: "", priority: "medium" })
  }

  const toggleTask = (taskId: string) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id === taskId) {
          const updatedTask = { ...task, completed: !task.completed }
          if (updatedTask.completed) {
            playCompletionSound()
            setCompletedAnimation(taskId)
            setTimeout(() => setCompletedAnimation(null), 1000)
          } else {
            playActionSound()
          }
          return updatedTask
        }
        return task
      }),
    )
  }

  const togglePin = (taskId: string) => {
    playActionSound()
    setTasks((prev) => prev.map((task) => (task.id === taskId ? { ...task, pinned: !task.pinned } : task)))
  }

  const moveToTrash = (taskId: string) => {
    const taskToDelete = tasks.find((task) => task.id === taskId)
    if (!taskToDelete) return

    playDeleteSound()
    const trashedTask = { ...taskToDelete, deletedAt: new Date() }
    setTrashedTasks((prev) => [...prev, trashedTask])
    setTasks((prev) => prev.filter((task) => task.id !== taskId))

    if (focusTaskId === taskId) {
      setFocusTaskId(null)
      setFocusMode(false)
    }
  }

  const restoreTask = (taskId: string) => {
    const taskToRestore = trashedTasks.find((task) => task.id === taskId)
    if (!taskToRestore) return

    playActionSound()
    const { deletedAt, ...restoredTask } = taskToRestore
    setTasks((prev) => [...prev, restoredTask])
    setTrashedTasks((prev) => prev.filter((task) => task.id !== taskId))
  }

  const permanentlyDelete = (taskId: string) => {
    playDeleteSound()
    setTrashedTasks((prev) => prev.filter((task) => task.id !== taskId))
  }

  const emptyTrash = () => {
    playDeleteSound()
    setTrashedTasks([])
  }

  const openDivisionDialog = (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId)
    if (!task) return

    playActionSound()
    setTaskToSplit(taskId)
    const initialNames = Array.from({ length: 3 }, (_, index) => `${task.title} - Parte ${index + 1}`)
    setDivisionData({
      parts: 3,
      baseName: task.title,
      customNames: initialNames,
    })
    setIsDivisionDialogOpen(true)
  }

  const updateDivisionParts = (newParts: number) => {
    const currentNames = divisionData.customNames
    const newNames = Array.from({ length: newParts }, (_, index) => {
      if (index < currentNames.length) {
        return currentNames[index]
      }
      return `${divisionData.baseName} - Parte ${index + 1}`
    })

    setDivisionData((prev) => ({
      ...prev,
      parts: newParts,
      customNames: newNames,
    }))
  }

  const updateCustomName = (index: number, name: string) => {
    setDivisionData((prev) => ({
      ...prev,
      customNames: prev.customNames.map((currentName, i) => (i === index ? name : currentName)),
    }))
  }

  const breakTaskIntoSubtasks = () => {
    if (!taskToSplit || divisionData.customNames.some((name) => !name.trim())) return

    const task = tasks.find((t) => t.id === taskToSplit)
    if (!task) return

    playActionSound()
    const subtasks: Task[] = divisionData.customNames.map((name, index) => ({
      id: `${taskToSplit}-${index + 1}`,
      title: name,
      priority: task.priority,
      completed: false,
      pinned: false,
    }))

    setTasks((prev) => [...prev.filter((t) => t.id !== taskToSplit), ...subtasks])

    setIsDivisionDialogOpen(false)
    setTaskToSplit(null)
    setDivisionData({ parts: 3, baseName: "", customNames: [] })
  }

  const enterFocusMode = (taskId: string) => {
    playActionSound()
    setFocusTaskId(taskId)
    setFocusMode(true)
  }

  const exitFocusMode = () => {
    playActionSound()
    setFocusMode(false)
    setFocusTaskId(null)
  }

  const getPriorityStyles = (priority: string, completed: boolean, pinned: boolean) => {
    let baseStyles =
      "backdrop-blur-xl border shadow-lg transition-all duration-300 hover:shadow-xl transform hover:scale-105"

    if (pinned && !completed) {
      baseStyles += " ring-2 ring-blue-400 ring-opacity-50 shadow-blue-200"
    }

    if (completed) return `${baseStyles} opacity-50 bg-gray-100 bg-opacity-10`

    switch (priority) {
      case "high":
        return `${baseStyles} bg-gradient-to-br from-red-100 from-opacity-40 to-pink-100 to-opacity-40 border-red-100 border-opacity-50 animate-pulse shadow-red-50`
      case "medium":
        return `${baseStyles} bg-gradient-to-br from-yellow-100 from-opacity-40 to-orange-100 to-opacity-40 border-yellow-100 border-opacity-50 shadow-yellow-50`
      case "low":
        return `${baseStyles} bg-gradient-to-br from-green-100 from-opacity-30 to-blue-100 to-opacity-30 border-green-100 border-opacity-40 shadow-green-50`
      default:
        return `${baseStyles} bg-white bg-opacity-15`
    }
  }

  const sortTasks = (tasks: Task[]) => {
    return [...tasks].sort((a, b) => {
      if (a.pinned && !b.pinned) return -1
      if (!a.pinned && b.pinned) return 1

      if (!a.completed && b.completed) return -1
      if (a.completed && !b.completed) return 1

      const priorityOrder = { high: 3, medium: 2, low: 1 }
      return priorityOrder[b.priority] - priorityOrder[a.priority]
    })
  }

  const filteredTasks = focusMode
    ? tasks.filter((task) => task.id === focusTaskId)
    : showCompleted
      ? sortTasks(tasks)
      : sortTasks(tasks.filter((task) => !task.completed))

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-100 via-gray-50 to-gray-200 p-4">
      <div className="fixed inset-0 bg-gradient-to-br from-gray-300 from-opacity-10 via-gray-200 via-opacity-10 to-gray-400 to-opacity-10 backdrop-blur-3xl -z-10" />

      <div className="max-w-4xl mx-auto">
        <div className="mb-8 p-6 rounded-3xl bg-white bg-opacity-20 backdrop-blur-xl border border-white border-opacity-30 shadow-2xl">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-700 to-gray-400 bg-clip-text text-transparent">
              FlowTask
            </h1>
            <div className="flex items-center gap-3">
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button
                    size="sm"
                    className="bg-gradient-to-r from-gray-700 to-gray-400 hover:from-gray-800 hover:to-gray-500 rounded-full px-6 py-2 shadow-md hover:shadow-lg transition-all duration-300 text-white"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Nova Tarefa
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-white border-gray-300">
                  <DialogHeader>
                    <DialogTitle className="text-gray-800">Adicionar Nova Tarefa</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <Input
                      placeholder="Título da tarefa..."
                      value={newTask.title}
                      onChange={(e) => setNewTask((prev) => ({ ...prev, title: e.target.value }))}
                      className="bg-gray-50 border-gray-300"
                    />
                    <Textarea
                      placeholder="Descrição (opcional)..."
                      value={newTask.description}
                      onChange={(e) => setNewTask((prev) => ({ ...prev, description: e.target.value }))}
                      className="bg-gray-50 border-gray-300"
                    />
                    <Select
                      value={newTask.priority}
                      onValueChange={(value: "high" | "medium" | "low") =>
                        setNewTask((prev) => ({ ...prev, priority: value }))
                      }
                    >
                      <SelectTrigger className="bg-gray-50 border-gray-300">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="high">Alta Prioridade</SelectItem>
                        <SelectItem value="medium">Média Prioridade</SelectItem>
                        <SelectItem value="low">Baixa Prioridade</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button onClick={addTask} className="w-full bg-gradient-to-r from-gray-600 to-gray-700 text-white">
                      Adicionar Tarefa
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              <Button
                onClick={() => setShowCompleted(!showCompleted)}
                variant="ghost"
                size="sm"
                className="text-gray-600 hover:bg-white hover:bg-opacity-20"
              >
                {showCompleted ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                {showCompleted ? "Ocultar" : "Mostrar"} Concluídas
              </Button>

              <Dialog open={isTrashOpen} onOpenChange={setIsTrashOpen}>
                <DialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-gray-600 hover:bg-white hover:bg-opacity-20 relative"
                  >
                    <Archive className="w-4 h-4" />
                    Lixeira
                    {trashedTasks.length > 0 && (
                      <Badge className="absolute -top-2 -right-2 h-5 w-5 p-0 text-xs bg-red-500">
                        {trashedTasks.length}
                      </Badge>
                    )}
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-white border-gray-300 max-w-3xl max-h-96 overflow-y-auto">
                  <DialogHeader>
                    <div className="flex items-center justify-between">
                      <DialogTitle className="text-gray-800">Lixeira ({trashedTasks.length} itens)</DialogTitle>
                      {trashedTasks.length > 0 && (
                        <Button
                          onClick={emptyTrash}
                          variant="outline"
                          size="sm"
                          className="bg-red-100 border-red-300 text-red-600 hover:bg-red-200"
                        >
                          Esvaziar Lixeira
                        </Button>
                      )}
                    </div>
                  </DialogHeader>
                  <div className="space-y-3">
                    {trashedTasks.length === 0 ? (
                      <div className="text-center py-8">
                        <Archive className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                        <p className="text-gray-600">A lixeira está vazia</p>
                        <p className="text-sm text-gray-500">Tarefas deletadas aparecerão aqui</p>
                      </div>
                    ) : (
                      trashedTasks.map((task) => (
                        <div key={task.id} className="p-4 rounded-xl bg-gray-100 border border-gray-200">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h4 className="font-semibold text-gray-800 mb-1">{task.title}</h4>
                              {task.description && <p className="text-sm text-gray-600 mb-2">{task.description}</p>}
                              <div className="flex items-center gap-2">
                                <Badge
                                  variant={
                                    task.priority === "high"
                                      ? "destructive"
                                      : task.priority === "medium"
                                        ? "default"
                                        : "secondary"
                                  }
                                >
                                  {task.priority === "high" ? "Alta" : task.priority === "medium" ? "Média" : "Baixa"}
                                </Badge>
                                {task.deletedAt && (
                                  <span className="text-xs text-gray-500">
                                    Deletado em {task.deletedAt.toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex gap-2 ml-4">
                              <Button
                                onClick={() => restoreTask(task.id)}
                                size="sm"
                                variant="outline"
                                className="bg-green-100 border-green-300 text-green-600 hover:bg-green-200"
                              >
                                <ArchiveRestore className="w-3 h-3 mr-1" />
                                Restaurar
                              </Button>
                              <Button
                                onClick={() => permanentlyDelete(task.id)}
                                size="sm"
                                variant="outline"
                                className="bg-red-100 border-red-300 text-red-600 hover:bg-red-200"
                              >
                                <Trash2 className="w-3 h-3 mr-1" />
                                Deletar
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </DialogContent>
              </Dialog>

              {focusMode && (
                <Button
                  onClick={exitFocusMode}
                  variant="outline"
                  size="sm"
                  className="bg-white bg-opacity-20 border-white border-opacity-30 hover:bg-white hover:bg-opacity-30"
                >
                  Sair do Foco
                </Button>
              )}
            </div>
          </div>

          {/* Pomodoro Timer */}
          <div className="flex items-center justify-center gap-6 p-4 rounded-2xl bg-white bg-opacity-10 backdrop-blur-sm">
            <div className="text-center">
              <div
                className="text-4xl font-black text-gray-800 mb-2 tracking-wider"
                style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}
              >
                {String(pomodoro.minutes).padStart(2, "0")}:{String(pomodoro.seconds).padStart(2, "0")}
              </div>
              <div className="text-sm text-gray-600">
                {pomodoro.isBreak ? "Pausa" : "Foco"} - Ciclo {pomodoro.cycle}
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={togglePomodoro}
                size="sm"
                className="bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700 text-white"
              >
                {pomodoro.isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </Button>
              <Button
                onClick={resetPomodoro}
                size="sm"
                variant="outline"
                className="bg-white bg-opacity-20 border-white border-opacity-30 hover:bg-white hover:bg-opacity-30"
              >
                <RotateCcw className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Edit Task Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="bg-white border-gray-300">
            <DialogHeader>
              <DialogTitle className="text-gray-800">Editar Tarefa</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                placeholder="Título da tarefa..."
                value={editTask.title}
                onChange={(e) => setEditTask((prev) => ({ ...prev, title: e.target.value }))}
                className="bg-gray-50 border-gray-300"
              />
              <Textarea
                placeholder="Descrição (opcional)..."
                value={editTask.description}
                onChange={(e) => setEditTask((prev) => ({ ...prev, description: e.target.value }))}
                className="bg-gray-50 border-gray-300"
              />
              <Select
                value={editTask.priority}
                onValueChange={(value: "high" | "medium" | "low") =>
                  setEditTask((prev) => ({ ...prev, priority: value }))
                }
              >
                <SelectTrigger className="bg-gray-50 border-gray-300">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">Alta Prioridade</SelectItem>
                  <SelectItem value="medium">Média Prioridade</SelectItem>
                  <SelectItem value="low">Baixa Prioridade</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex gap-2">
                <Button onClick={saveEditTask} className="flex-1 bg-gradient-to-r from-gray-600 to-gray-700 text-white">
                  Salvar Alterações
                </Button>
                <Button
                  onClick={() => setIsEditDialogOpen(false)}
                  variant="outline"
                  className="bg-gray-100 border-gray-300 hover:bg-gray-200"
                >
                  Cancelar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Division Dialog */}
        <Dialog open={isDivisionDialogOpen} onOpenChange={setIsDivisionDialogOpen}>
          <DialogContent className="bg-white border-gray-300 max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-gray-800">Dividir Tarefa</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label className="text-gray-800">Dividir em quantas partes:</Label>
                <Select
                  value={divisionData.parts.toString()}
                  onValueChange={(value) => updateDivisionParts(Number.parseInt(value))}
                >
                  <SelectTrigger className="bg-gray-50 border-gray-300">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2">2 partes</SelectItem>
                    <SelectItem value="3">3 partes</SelectItem>
                    <SelectItem value="4">4 partes</SelectItem>
                    <SelectItem value="5">5 partes</SelectItem>
                    <SelectItem value="6">6 partes</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-3">
                <Label className="text-gray-800">Personalize o nome de cada parte:</Label>
                {divisionData.customNames.map((name, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <span className="text-sm text-gray-600 w-16">Parte {index + 1}:</span>
                    <Input
                      placeholder={`Nome da parte ${index + 1}`}
                      value={name}
                      onChange={(e) => updateCustomName(index, e.target.value)}
                      className="bg-gray-50 border-gray-300 flex-1"
                    />
                    <Button
                      onClick={() => {
                        const newNames = divisionData.customNames.filter((_, i) => i !== index)
                        if (newNames.length >= 2) {
                          setDivisionData((prev) => ({
                            ...prev,
                            parts: prev.parts - 1,
                            customNames: newNames,
                          }))
                        }
                      }}
                      variant="ghost"
                      size="sm"
                      className="p-1 h-8 w-8 hover:bg-red-100"
                      disabled={divisionData.parts <= 2}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-lg bg-gray-100">
                <p className="text-sm text-gray-600 mb-2">Prévia das tarefas que serão criadas:</p>
                {divisionData.customNames.map((name, index) => (
                  <p key={index} className="text-sm text-gray-500">
                    • {name || `Parte ${index + 1} (sem nome)`}
                  </p>
                ))}
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={breakTaskIntoSubtasks}
                  className="flex-1 bg-gradient-to-r from-gray-600 to-gray-700 text-white"
                  disabled={divisionData.customNames.some((name) => !name.trim())}
                >
                  <Scissors className="w-4 h-4 mr-2" />
                  Dividir Tarefa
                </Button>
                <Button
                  onClick={() => setIsDivisionDialogOpen(false)}
                  variant="outline"
                  className="bg-gray-100 border-gray-300 hover:bg-gray-200"
                >
                  Cancelar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Tasks List */}
        <div className="space-y-4">
          {filteredTasks.map((task) => (
            <div
              key={task.id}
              className={`p-6 rounded-2xl relative ${getPriorityStyles(task.priority, task.completed, task.pinned)} ${
                completedAnimation === task.id ? "animate-bounce" : ""
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4 flex-1">
                  <Button
                    onClick={() => toggleTask(task.id)}
                    variant="ghost"
                    size="sm"
                    className="mt-1 p-0 h-auto hover:bg-transparent"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-6 h-6 text-green-600" />
                    ) : (
                      <Circle className="w-6 h-6 text-gray-400 hover:text-gray-600" />
                    )}
                  </Button>

                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <h3
                        className={`text-lg font-semibold ${task.completed ? "line-through text-gray-500" : "text-gray-800"}`}
                      >
                        {task.title}
                      </h3>
                      <div className="flex items-center gap-1">
                        <Button
                          onClick={() => openEditDialog(task)}
                          variant="ghost"
                          size="sm"
                          className="p-1 h-auto hover:bg-white hover:bg-opacity-20"
                        >
                          <Edit3 className="w-4 h-4 text-gray-400 hover:text-gray-600" />
                        </Button>
                        <Button
                          onClick={() => togglePin(task.id)}
                          variant="ghost"
                          size="sm"
                          className="p-1 h-auto hover:bg-white hover:bg-opacity-20"
                        >
                          {task.pinned ? (
                            <Pin className="w-4 h-4 text-blue-600" />
                          ) : (
                            <PinOff className="w-4 h-4 text-gray-400 hover:text-gray-600" />
                          )}
                        </Button>
                        <Button
                          onClick={() => moveToTrash(task.id)}
                          variant="ghost"
                          size="sm"
                          className="p-1 h-auto hover:bg-red-100 hover:bg-opacity-20"
                        >
                          <Trash2 className="w-4 h-4 text-gray-400 hover:text-red-600" />
                        </Button>
                      </div>
                    </div>

                    {task.description && (
                      <p className={`text-sm mb-3 ${task.completed ? "text-gray-400" : "text-gray-600"}`}>
                        {task.description}
                      </p>
                    )}

                    <div className="flex items-center gap-2 mb-3">
                      <Badge
                        variant={
                          task.priority === "high"
                            ? "destructive"
                            : task.priority === "medium"
                              ? "default"
                              : "secondary"
                        }
                      >
                        {task.priority === "high" && <AlertCircle className="w-3 h-3 mr-1" />}
                        {task.priority === "medium" && <Clock className="w-3 h-3 mr-1" />}
                        {task.priority === "low" && <Minus className="w-3 h-3 mr-1" />}
                        {task.priority === "high" ? "Alta" : task.priority === "medium" ? "Média" : "Baixa"}
                      </Badge>
                      {task.pinned && (
                        <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                          <Pin className="w-3 h-3 mr-1" />
                          Fixado
                        </Badge>
                      )}
                    </div>

                    {!task.completed && (
                      <div className="flex gap-2 flex-wrap">
                        <Button
                          onClick={() => enterFocusMode(task.id)}
                          size="sm"
                          variant="outline"
                          className="bg-white bg-opacity-20 border-white border-opacity-30 hover:bg-white hover:bg-opacity-30 text-xs"
                        >
                          <Zap className="w-3 h-3 mr-1" />
                          Focar
                        </Button>
                        <Button
                          onClick={() => openDivisionDialog(task.id)}
                          size="sm"
                          variant="outline"
                          className="bg-white bg-opacity-20 border-white border-opacity-30 hover:bg-white hover:bg-opacity-30 text-xs"
                        >
                          <Scissors className="w-3 h-3 mr-1" />
                          Dividir
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {filteredTasks.length === 0 && (
            <div className="text-center py-12">
              <h3 className="text-xl font-semibold text-gray-600 mb-2">
                {focusMode ? "Nenhuma tarefa em foco" : "Nenhuma tarefa encontrada"}
              </h3>
              <p className="text-gray-500">
                {focusMode ? "Selecione uma tarefa para focar" : "Adicione uma nova tarefa para começar"}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
