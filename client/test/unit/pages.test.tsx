// Mock all API modules
jest.mock('../../src/api/projects.api', () => ({
	getMyProjects: jest.fn(() => [
		{
			id: 1,
			title: 'Demo Project',
			description: 'A demo project for testing',
			startDate: '2024-01-01',
			dueDate: '2024-12-31',
			createdByUserId: 1,
			createdAt: '2024-01-01T00:00:00Z',
			updatedAt: '2024-01-02T00:00:00Z',
			tasks: [
				{
					id: 101,
					title: 'Demo Task',
					description: 'A demo task',
					status: 'todo',
					priority: 'medium',
					startDate: '2024-01-01',
					dueDate: '2024-01-10',
					projectId: 1,
					position: 1,
				},
			],
		},
	]),
	getProjectById: jest.fn((id) => ({
		id,
		title: 'Demo Project',
		description: 'A demo project for testing',
		startDate: '2024-01-01',
		dueDate: '2024-12-31',
		createdByUserId: 1,
		createdAt: '2024-01-01T00:00:00Z',
		updatedAt: '2024-01-02T00:00:00Z',
		tasks: [],
	})),
	getUsersForProject: jest.fn(() => [
		{
			userId: 1,
			firstName: 'Test',
			lastName: 'User',
			phoneNumber: '123456789',
			email: 'test@example.com',
			imageUrl: 'https://example.com/avatar.png',
		},
	]),
	getProjectAuthor: jest.fn(() => ({
		firstName: 'A',
		lastName: 'B',
		email: 'a@b.com',
		phoneNumber: '123456789',
		imageUrl: 'https://example.com/avatar.png',
	})),
	createProject: jest.fn((data) => ({
		id: 2,
		...data,
		createdAt: '2024-01-01T00:00:00Z',
		updatedAt: '2024-01-01T00:00:00Z',
	})),
	updateProject: jest.fn((id, data) => ({
		id,
		...data,
		createdAt: '2024-01-01T00:00:00Z',
		updatedAt: '2024-01-02T00:00:00Z',
	})),
	deleteProject: jest.fn(() => {}),
}));

jest.mock('../../src/api/users.api', () => ({
	searchUsers: jest.fn(() => [
		{ id: 1, email: 'test@example.com', firstName: 'Test', lastName: 'User' },
		{ id: 2, email: 'jane@example.com', firstName: 'Jane', lastName: 'Doe' },
	]),
}));

jest.mock('../../src/api/comments.api', () => ({
	getCommentsByTask: jest.fn(() => [
		{
			id: 1,
			taskId: 101,
			authorUserId: 1,
			parentCommentId: null,
			content: 'This is a comment',
			createdAt: '2024-01-05T12:00:00Z',
			author: {
				id: 1,
				firstName: 'Test',
				lastName: 'User',
				imageUrl: 'https://example.com/avatar.png',
			},
			replies: [],
		},
	]),
	createComment: jest.fn(() => ({
		id: 2,
		taskId: 101,
		authorUserId: 1,
		parentCommentId: null,
		content: 'New comment',
		createdAt: '2024-01-06T12:00:00Z',
		author: {
			id: 1,
			firstName: 'Test',
			lastName: 'User',
			imageUrl: 'https://example.com/avatar.png',
		},
		replies: [],
	})),
	replyToComment: jest.fn(() => ({
		id: 3,
		taskId: 101,
		authorUserId: 2,
		parentCommentId: 1,
		content: 'Reply comment',
		createdAt: '2024-01-07T12:00:00Z',
		author: {
			id: 2,
			firstName: 'Jane',
			lastName: 'Doe',
			imageUrl: 'https://example.com/avatar2.png',
		},
		replies: [],
	})),
	updateComment: jest.fn(() => ({
		id: 1,
		taskId: 101,
		authorUserId: 1,
		parentCommentId: null,
		content: 'Updated comment',
		createdAt: '2024-01-05T12:00:00Z',
		author: {
			id: 1,
			firstName: 'Test',
			lastName: 'User',
			imageUrl: 'https://example.com/avatar.png',
		},
		replies: [],
	})),
	deleteComment: jest.fn(() => {}),
}));

jest.mock('../../src/api/files.api', () => ({
	getProjectFiles: jest.fn(() => [
		{
			id: 1,
			fileName: 'demo.pdf',
			fileSize: 1024,
			mimeType: 'application/pdf',
			uploadedByUserId: 1,
			projectId: 1,
			createdAt: '2024-01-03T10:00:00Z',
			uploader: { firstName: 'Test', lastName: 'User' },
		},
	]),
	uploadProjectFile: jest.fn(() => ({
		id: 2,
		fileName: 'upload.txt',
		fileSize: 512,
		mimeType: 'text/plain',
		uploadedByUserId: 1,
		projectId: 1,
		createdAt: '2024-01-04T10:00:00Z',
		uploader: { firstName: 'Test', lastName: 'User' },
	})),
	downloadFile: jest.fn(() => {}),
	deleteFile: jest.fn(() => {}),
}));

jest.mock('../../src/api/notifications.api', () => ({
	getNotifications: jest.fn(() => [
		{
			id: 1,
			userId: 1,
			type: 'project_add',
			title: 'Project Added',
			content: 'You were added to a project',
			relatedEntityType: 'project',
			relatedEntityId: 1,
			isRead: false,
			createdAt: '2024-01-01T00:00:00Z',
			updatedAt: '2024-01-01T00:00:00Z',
		},
	]),
	getUnreadCount: jest.fn(() => ({ unreadCount: 1 })),
	markNotificationAsRead: jest.fn(() => ({
		id: 1,
		userId: 1,
		type: 'project_add',
		title: 'Project Added',
		content: 'You were added to a project',
		relatedEntityType: 'project',
		relatedEntityId: 1,
		isRead: true,
		createdAt: '2024-01-01T00:00:00Z',
		updatedAt: '2024-01-01T00:00:00Z',
	})),
	markAllNotificationsAsRead: jest.fn(() => ({ success: true })),
	getUserNotificationPreferences: jest.fn(() => ({
		id: 1,
		userId: 1,
		notifyOnProjectAdd: true,
		notifyOnTaskAssign: true,
		notifyOnTaskComment: true,
		notifyOnTaskDue: true,
		allNotificationsEnabled: true,
		emailNotificationsEnabled: true,
		createdAt: '2024-01-01T00:00:00Z',
		updatedAt: '2024-01-01T00:00:00Z',
	})),
	updateUserNotificationPreferences: jest.fn((data) => ({
		id: 1,
		userId: 1,
		...data,
		createdAt: '2024-01-01T00:00:00Z',
		updatedAt: '2024-01-01T00:00:00Z',
	})),
	toggleAllNotifications: jest.fn(() => ({ success: true })),
	toggleEmailNotifications: jest.fn(() => ({ success: true })),
}));

jest.mock('../../src/api/projectMembers.api', () => ({
	getProjectMembers: jest.fn(() => [
		{
			userId: 1,
			firstName: 'Test',
			lastName: 'User',
			phoneNumber: '123456789',
			email: 'test@example.com',
			imageUrl: 'https://example.com/avatar.png',
		},
	]),
	checkProjectMembership: jest.fn(() => ({ isMember: true, member: { userId: 1 } })),
	addProjectMember: jest.fn(() => {}),
	removeProjectMember: jest.fn(() => {}),
}));

jest.mock('../../src/api/taskAssignments.api', () => ({
	getUsersForTask: jest.fn(() => [
		{
			taskId: 101,
			userId: 1,
			assignedAt: '2024-01-02T10:00:00Z',
			user: {
				id: 1,
				firstName: 'Test',
				lastName: 'User',
				email: 'test@example.com',
				imageUrl: 'https://example.com/avatar.png',
				phoneNumber: '123456789',
				createdAt: '2024-01-01T00:00:00Z',
				updatedAt: '2024-01-02T00:00:00Z',
			},
		},
	]),
	assignUserToTask: jest.fn(() => ({
		assignment: {
			taskId: 101,
			userId: 1,
			assignedAt: '2024-01-02T10:00:00Z',
		},
	})),
	unassignUserFromTask: jest.fn(() => {}),
	getTasksForUser: jest.fn(() => [
		{
			id: 101,
			title: 'Demo Task',
			description: 'A demo task',
			status: 'todo',
			priority: 'medium',
			startDate: '2024-01-01',
			dueDate: '2024-01-10',
			projectId: 1,
			position: 1,
		},
	]),
}));

jest.mock('../../src/api/tasks.api', () => ({
	getTasksByProject: jest.fn(() => [
		{
			id: 101,
			title: 'Demo Task',
			description: 'A demo task',
			status: 'todo',
			priority: 'medium',
			startDate: '2024-01-01',
			dueDate: '2024-01-10',
			projectId: 1,
			position: 1,
		},
	]),
	getTasksForUser: jest.fn(() => [
		{
			id: 101,
			title: 'Demo Task',
			description: 'A demo task',
			status: 'todo',
			priority: 'medium',
			startDate: '2024-01-01',
			dueDate: '2024-01-10',
			projectId: 1,
			position: 1,
		},
	]),
	getTaskById: jest.fn(() => ({
		id: 101,
		title: 'Demo Task',
		description: 'A demo task',
		status: 'todo',
		priority: 'medium',
		startDate: '2024-01-01',
		dueDate: '2024-01-10',
		projectId: 1,
		position: 1,
	})),
	createTask: jest.fn((data) => ({
		id: 102,
		...data,
		position: 2,
	})),
	updateTask: jest.fn((id, data) => ({
		id,
		...data,
		position: 1,
	})),
	updateTaskStatus: jest.fn(() => {}),
	moveTask: jest.fn(() => {}),
	deleteTask: jest.fn(() => {}),
}));

jest.mock('../../src/api/team.api', () => ({
	getProjectsWithUsers: jest.fn(() => Promise.resolve([
		{
			id: 1,
			title: 'Demo Project',
			description: 'A demo project for testing',
			startDate: '2024-01-01',
			dueDate: '2024-12-31',
			createdByUserId: 1,
			createdAt: '2024-01-01T00:00:00Z',
			updatedAt: '2024-01-02T00:00:00Z',
			tasks: [],
			members: [
				{
					userId: 1,
					firstName: 'Test',
					lastName: 'User',
					phoneNumber: '123456789',
					email: 'test@example.com',
					imageUrl: 'https://example.com/avatar.png',
				},
			],
			author: {
				firstName: 'A',
				lastName: 'B',
				email: 'a@b.com',
				phoneNumber: '123456789',
				imageUrl: 'https://example.com/avatar.png',
			},
		},
	])),
}));

jest.mock('../../src/api/conversations.api', () => ({
	getUserConversations: jest.fn(() => [
		{
			id: 1,
			type: 'DIRECT',
			displayName: 'Test User',
			participants: [
				{
					id: 1,
					firstName: 'Test',
					lastName: 'User',
					email: 'test@example.com',
					imageUrl: 'https://example.com/avatar.png',
				},
			],
			lastMessage: {
				id: 1,
				content: 'Hello',
				createdAt: '2024-01-01T00:00:00Z',
			},
		},
	]),
	getConversationMessages: jest.fn(() => [
		{
			id: 1,
			conversationId: 1,
			authorId: 1,
			content: 'Hello',
			createdAt: '2024-01-01T00:00:00Z',
			updatedAt: '2024-01-01T00:00:00Z',
		},
	]),
	sendMessage: jest.fn(() => ({
		id: 2,
		conversationId: 1,
		authorId: 1,
		content: 'Test message',
		createdAt: '2024-01-01T00:00:00Z',
		updatedAt: '2024-01-01T00:00:00Z',
	})),
}));

jest.mock('@fullcalendar/react', () => ({
	__esModule: true,
	default: () => null,
}));
jest.mock('@fullcalendar/daygrid', () => ({}));
jest.mock('@fullcalendar/interaction', () => ({}));
jest.mock('@fullcalendar/timegrid', () => ({}));
jest.mock('preact', () => ({
	h: jest.fn(),
	Component: jest.fn(),
}));
jest.mock('preact/hooks', () => ({}));

import { render, screen } from '@testing-library/react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../../src/providers/AuthProvider';
import { SocketProvider } from '../../src/providers/SocketProvider';
import { ColorSchemeProvider } from '../../src/providers/colorProvider';
import '@testing-library/jest-dom';

// Mock user for authenticated tests
const MOCK_USER = {
	id: 1,
	email: 'test@example.com',
	firstName: 'Test',
	lastName: 'User',
	imageUrl: 'https://example.com/avatar.png',
	phoneNumber: '123456789',
};

// Mock authService to return authenticated user
jest.mock('../../src/services/authService', () => ({
	authService: {
		getProfile: jest.fn(() => Promise.resolve(MOCK_USER)),
		login: jest.fn(() => Promise.resolve({ accessToken: 'mock-token' })),
		register: jest.fn(() => Promise.resolve({ accessToken: 'mock-token' })),
		logout: jest.fn(() => Promise.resolve()),
	},
}));

// Setup localStorage mock
beforeAll(() => {
	localStorage.setItem('accessToken', 'mock-token-jwt');
});

afterEach(() => {
	localStorage.clear();
});

// Custom test wrapper with all required providers and mocked auth
const TestWrapper = ({ children }: { children: React.ReactNode }) => {
	return (
		<BrowserRouter>
			<AuthProvider>
				<SocketProvider>
					<ColorSchemeProvider>{children}</ColorSchemeProvider>
				</SocketProvider>
			</AuthProvider>
		</BrowserRouter>
	);
};

// Import pages
import Homepage from '../../src/pages/Homepage';
import LoginPage from '../../src/pages/LoginPage';
import ProjectListPage from '../../src/pages/ProjectListPage';
import Project from '../../src/pages/Project';
import Tasks from '../../src/pages/Tasks';
import Task from '../../src/pages/Task';
import Team from '../../src/pages/Team';
import ProfilePage from '../../src/pages/ProfilePage';
import MessagesPage from '../../src/pages/MessagesPage';
import ProjectCalendar from '../../src/pages/ProjectCalendar';

describe('Page Tests with Mock User', () => {
	describe('Homepage', () => {
		it('renders without crashing', () => {
			render(
				<TestWrapper>
					<Routes>
						<Route path="/" element={<Homepage />} />
					</Routes>
				</TestWrapper>
			);
			// Check that page renders
			expect(document.body).toBeInTheDocument();
		});
	});

	describe('LoginPage', () => {
		it('renders login form', () => {
			render(
				<TestWrapper>
					<Routes>
						<Route path="/" element={<LoginPage />} />
					</Routes>
				</TestWrapper>
			);
			expect(screen.getByRole('heading', { name: /anmeldung/i })).toBeInTheDocument();
		});
	});

	describe('ProjectListPage', () => {
		it('renders without crashing with mock user', () => {
			render(
				<TestWrapper>
					<Routes>
						<Route path="/" element={<ProjectListPage />} />
					</Routes>
				</TestWrapper>
			);
			expect(document.body).toBeInTheDocument();
		});
	});

	describe('Project', () => {
		it('renders without crashing with mock user', () => {
			render(
				<TestWrapper>
					<Routes>
						<Route path="/project/:projectId" element={<Project />} />
					</Routes>
				</TestWrapper>
			);
			expect(document.body).toBeInTheDocument();
		});
	});

	describe('Tasks', () => {
		it('renders without crashing with mock user', () => {
			render(
				<TestWrapper>
					<Routes>
						<Route path="/" element={<Tasks />} />
					</Routes>
				</TestWrapper>
			);
			expect(document.body).toBeInTheDocument();
		});
	});

	describe('Task', () => {
		it('renders without crashing with mock user', () => {
			render(
				<TestWrapper>
					<Routes>
						<Route path="/task/:taskId" element={<Task />} />
					</Routes>
				</TestWrapper>
			);
			expect(document.body).toBeInTheDocument();
		});
	});

	describe('Team', () => {
		it('renders without crashing with mock user', () => {
			render(
				<TestWrapper>
					<Routes>
						<Route path="/" element={<Team />} />
					</Routes>
				</TestWrapper>
			);
			expect(document.body).toBeInTheDocument();
		});
	});

	describe('ProfilePage', () => {
		it('renders without crashing with mock user', () => {
			render(
				<TestWrapper>
					<Routes>
						<Route path="/profile" element={<ProfilePage />} />
					</Routes>
				</TestWrapper>
			);
			expect(document.body).toBeInTheDocument();
		});
	});

	describe('MessagesPage', () => {
		it('renders without crashing with mock user', () => {
			render(
				<TestWrapper>
					<Routes>
						<Route path="/messages" element={<MessagesPage />} />
					</Routes>
				</TestWrapper>
			);
			expect(document.body).toBeInTheDocument();
		});
	});

	describe('ProjectCalendar', () => {
		it('renders without crashing with mock user', () => {
			render(
				<TestWrapper>
					<Routes>
						<Route path="/project/:projectId/calendar" element={<ProjectCalendar />} />
					</Routes>
				</TestWrapper>
			);
			expect(document.body).toBeInTheDocument();
		});
	});
});
