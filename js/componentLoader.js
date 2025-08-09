class ComponentLoader {
    static async loadComponent(containerId, path) {
        try {
            const response = await fetch(path);
            if (!response.ok) {
                throw new Error(`Failed to load component: ${path}`);
            }
            const html = await response.text();
            const container = document.getElementById(containerId);
            if (container) {
                container.innerHTML = html;
            } else {
                console.error(`Container with ID '${containerId}' not found`);
            }
        } catch (error) {
            console.error('Error loading component:', error);
        }
    }

    static async loadAllComponents() {
        await Promise.all([
            this.loadComponent('header-container', 'components/header.html'),
            this.loadComponent('search-container', 'components/search.html'),
            this.loadComponent('kanban-container', 'components/kanban-board.html'),
            this.loadComponent('modal-container', 'components/task-modal.html')
        ]);
        
        document.dispatchEvent(new Event('componentsLoaded'));
    }
}

document.addEventListener('DOMContentLoaded', () => {
    ComponentLoader.loadAllComponents();
});
