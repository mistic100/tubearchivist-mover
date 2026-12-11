import { UnmanicTask } from 'types/UnmanicTask';
import { VideoDoc } from 'types/VideoDoc';
import { fetchJson, truncate } from './utils';

const MAX_ITEMS = 10;

class UnmanicTasks extends HTMLElement {
    private dropdown: HTMLElement;
    private badge: HTMLElement;
    private list: HTMLElement;

    connectedCallback() {
        this.render();

        this.dropdown = this.querySelector('wa-dropdown')!;
        this.badge = this.querySelector('wa-badge')!;
        this.list = this.querySelector('wa-dropdown')!;

        this.refresh();
        setInterval(() => this.refresh(), 10000);
    }

    render() {
        this.innerHTML = `
        <wa-dropdown style="display: none">
            <wa-button variant="brand" slot="trigger">
                <wa-icon name="bell" label="Unmanic tasks"></wa-icon>
                <wa-badge pill>0</wa-badge>
            </wa-button>

            <h3>Unmanic tasks</h3>
        </wa-dropdown>

        <style>
            unmanic-tasks {
                wa-button::part(button) {
                    width: var(--wa-form-control-height) !important;
                }
                wa-progress-ring {
                    --size: 14px;
                    --track-width: 2px;
                    --indicator-width: 2px;
                }
            }
        </style>
        `;
    }

    async refresh() {
        const tasks = await this.fetchTasks();

        this.dropdown.style.display = tasks.length ? '' : 'none';

        this.badge.innerHTML = `${tasks.length}`;

        this.list.querySelectorAll('wa-dropdown-item').forEach(element => {
            element.remove();
        });

        tasks.slice(0, MAX_ITEMS).forEach(task => {
            const item = document.createElement('wa-dropdown-item');
            item.innerHTML = `
                ${truncate(task.title, 50)}
                <span slot="details">
                    ${task.task_state === 'working'
                        ? task.percent 
                            ? `<wa-progress-ring value="${task.percent}"></wa-progress-ring>`
                            : '<wa-spinner></wa-spinner>'
                        : '<wa-icon name="circle-pause"></wa-icon>'
                    }
                </span>
            `;
            this.list.appendChild(item);
        });

        if (tasks.length > MAX_ITEMS) {
            const item = document.createElement('wa-dropdown-item');
            item.innerHTML = `(${tasks.length - MAX_ITEMS} more)`;
            this.list.appendChild(item);
        }
    }

    async fetchTasks() {
        const { ok, data } = await fetchJson<Array<VideoDoc & UnmanicTask>>('/api/unmanic/tasks');
        return ok ? data : [];
    }
}

customElements.define('unmanic-tasks', UnmanicTasks);
