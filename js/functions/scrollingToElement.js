export function scrollElementIntoView({ container, element, scrollByX = true, scrollByY = true }) {
    if (!container || !element) return Promise.resolve();

    const containerRect = container.getBoundingClientRect();
    const elRect = element.getBoundingClientRect();

    const maxTop = Math.max(0, container.scrollHeight - container.clientHeight);
    const maxLeft = Math.max(0, container.scrollWidth - container.clientWidth);

    const rawTop =
        elRect.top - containerRect.top + container.scrollTop - (container.clientHeight / 2) + (element.offsetHeight / 2);
    const rawLeft =
        elRect.left - containerRect.left + container.scrollLeft - (container.clientWidth / 2) + (element.offsetWidth / 2);

    const targetTop = scrollByY ? Math.min(Math.max(0, rawTop), maxTop) : container.scrollTop;
    const targetLeft = scrollByX ? Math.min(Math.max(0, rawLeft), maxLeft) : container.scrollLeft;

    if (Math.abs(targetTop - container.scrollTop) < 1 && Math.abs(targetLeft - container.scrollLeft) < 1) {
        return Promise.resolve();
    }

    return new Promise((resolve) => {
        let settled = false;
        let debounceTimer = null;
        let safetyTimer = null;

        const finish = () => {
            if (settled) return;
            settled = true;
            clearTimeout(debounceTimer);
            clearTimeout(safetyTimer);
            container.removeEventListener('scrollend', finish);
            container.removeEventListener('scroll', onScroll);
            resolve();
        };

        const onScroll = () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(finish, 100);
        };

        if ('onscrollend' in container) {
            container.addEventListener('scrollend', finish, { once: true });
        } else {
            container.addEventListener('scroll', onScroll, { passive: true });
            debounceTimer = setTimeout(finish, 150);
        }

        safetyTimer = setTimeout(finish, 2000);
        console.log(element);
        container.scrollTo({
            top: targetTop,
            left: targetLeft,
            behavior: 'smooth'
        });
    });
}
