import { fromHtml } from "../functions/html.js";
import { getRandomID } from "../functions/randomID.js";
import { updateStateBox } from "../functions/stateBoxClick.js";

const iconCheckbox = ({ event, onChange, id, checked, label, name, isRadio, classList = [], dataset = [], iconName }) => {
    id ??= getRandomID();
    return `
        <div class="${isRadio ? "radio" : "checkbox"}-input_container compact ${classList.join(" ")}">
            <input ${[
            `type="${isRadio ? "radio" : "checkbox"}"`,
            id && `id="${id}"`,
            `name="${name || id}"`,
            checked && "checked",
            ...dataset.map(prop => `data-${prop.name}="${prop.value}"`)
        ].filter(Boolean).join(" ")}
            >
            <label class="checkbox-input checkbox-icon-input" ${id ? `for="${id}"` : ""}>
                <i class="svg-icon checkbox-icon ${iconName}">${label ?? ""}</i>
            </label>
        </div>
    `;

}
const checkbox = ({ event, onChange, id, checked, label, name, isRadio, classList = [], dataset = [] }) => {
    id ??= getRandomID();
    return `
        <div class="${isRadio ? "radio" : "checkbox"}-input_container ${classList.join(" ")}">
            <input ${[
            `type="${isRadio ? "radio" : "checkbox"}"`,
            id && `id="${id}"`,
            `name="${name || id}"`,
            checked && "checked",
            ...dataset.map(prop => `data-${prop.name}="${prop.value}"`)
        ].filter(Boolean).join(" ")}
            >
            <label class="checkbox-input" ${id ? `for="${id}"` : ""}>
                ${label}
            </label>
        </div>
    `;

}
const statebox = ({ state, type, property, value, id, label, sectionCode }) => `
    <div 
            class="statebox statebox__container" 
            data-state="${state ?? 0}" 
            data-value="${value}" 
            data-property="${property}">
            <input 
                type="checkbox" 
                name="statebox-${id}-checkbox"
                id="statebox-${id}"
                checked
                ></input>
            <label class="statebox__label statebox-input" for="statebox-${id}">${label}</label>
        </div>
`;
const stepper = ({ initValue, step, label }) => `
    <div 
        class="stepper stepper__container" 
        data-value="${initValue}" 
        data-step="${step}">
            <button class="stepper__button stepper__decrease">-</button>
            <label class="stepper__label">
                ${label}: <span class="stepper__label-value">${initValue}</span>
            </label>
            <button class="stepper__button stepper__encrease">+</button>
    </div>
`;
const radioButton = (props) => {
    return checkbox({ ...props, isRadio: true });
}
const container = ({ label }) => {
    return `
        <div class="inputs-container" label="${label}"/>
    `;
}
const textInput = ({ prefix, title, id, value, label, isNumber, isSearch, placeholder, classList = [] }) => {
    return `
    <div class="${isSearch ? "search" : "text"}-input-wrapper">
        <input ${[
            `type="${isNumber ? "number" : isSearch ? "search" : "text"}"`,
            (title || prefix) && `data-title="${title || prefix}"`,
            `class="text-input ${classList.join(" ")}"`,
            id && `id="${id}"`,
            value !== undefined && `value="${value}"`,
            label && `placeholder="${placeholder || label}"`,
        ]
            .filter(Boolean)
            .join(" ")}
        />
        <button id="${id}-clear" class="search-input-clear" type="button" data-title="${lang.clear}"></button>
    </div>
    `;

}
const numberInput = (props) => {
    return textInput({ ...props, isNumber: true });
}
const searchInput = (props) => {
    return textInput({ ...props, isSearch: true });
}

const selectorInput = ({ id, label }) => {
    return `
        <button class="select-button" id="${id}">
            ${label}
        </button>
    `;
}

const button = ({ event, onClick, label, id, hint }) => {
    return `
        <button ${[
            id && `id="${id}"`,
            'class="button-input"',
            hint && `data-title="${hint}"`,
        ]
            .filter(Boolean)
            .join(" ")}>
            ${label}
        </button>
    `;
}
const iconButton = ({ event, onClick, label, id, hint, iconName }) => {
    return `
        <button ${[
            id && `id="${id}"`,
            'class="button-input icon-button-input"',
            hint && `data-title="${hint}"`,
        ]
            .filter(Boolean)
            .join(" ")}>
            <i class="svg-icon ${iconName}">${label ?? ""}</i>
        </button>
    `;
}
const group = ({ label }) => {
    return `
       <div class="group-header">${label}</div>
    `
}
const colorInput = ({ value, id, label, onChange }) => {


    return `
        <div class="color-input__container" style="--color:${value}">
            <div class="color-input__preview" onclick="this.nextElementSibling.click()"></div>
            <input 
                type="color" 
                class="color-input" 
                value="${value}" 
                id="${id}" 
                data-title="${label}" 
            />
            ${textInput({ title: label, label: value, value })}
        </div>
    `;
}

const inputElement = (props) => {
    const { hint } = props;
    const inputElement = fromHtml(inputHtml(props));
    hint && (inputElement.dataset.title = hint);
    addEvents(inputElement, props);

    return inputElement;
}
const plainText = ({ value }) => {
    return `<p class="plain-text">${value}</p>`
}
const addEvents = (element, props) => {
    const onColorChange = (event) => {
        const textInput = event.currentTarget;
        const container = textInput.closest('.color-input__container');

        if (container) {
            container.style.setProperty('--color', textInput.value)
        };
    }

    const { onChange, onClick, onInput, type, elements } = props;
    if (type === inputTypes.COLOR) {
        const textInput = element.querySelector('input[type="text"]');
        const colorInput = element.querySelector('input[type="color"]');

        textInput?.addEventListener("input", (event) => {
            onColorChange(event);
            onChange(event);
        });
        colorInput?.addEventListener("change", (event) => {
            const colorValue = event.currentTarget.value;
            textInput.value = colorValue;
            onChange(event);
        });
    }
    else if (type === inputTypes.SELECTOR) {
        element.addEventListener("click", event => {
            event => event.stopPropagation();
            ui.showContextmenu({
                event, menuItems: elements
            })
        }
        )
    }
    else if (type === inputTypes.STEPPER) {
        const updateValue = (value) => {
            value = Math.round(value * 100) / 100;
            container.dataset.value = value;
            labelValueElement.innerText = value;
            onChange(value);
        }
        const encreaseButton = element.querySelector(".stepper__encrease");
        const decreaseButton = element.querySelector(".stepper__decrease");
        const labelValueElement = element.querySelector(".stepper__label-value");
        const container = element.querySelector(".stepper") || element;
        const step = +container.dataset.step;
        let curValue = +container.dataset.value;

        encreaseButton.addEventListener("click", () => {
            event => event.stopPropagation();
            curValue += step;
            updateValue(curValue);
        })
        decreaseButton.addEventListener("click", () => {
            event => event.stopPropagation();
            curValue -= step;
            updateValue(curValue);
        })
    }
    else if (type === inputTypes.CONTAINER) {

    }
    else {
        const input = element?.querySelector("input");
        if (onChange) {
            input?.addEventListener("change", (event) => {
                const statebox = event.target.closest(".statebox");
                if (statebox) {
                    const currentState = updateStateBox(statebox)
                    onChange(currentState);
                }
                else {
                    onChange(event);
                }
            });
            element.querySelector("button.search-input-clear")?.addEventListener("click", event => {
                event.stopPropagation();
                input.value = "";
                input.dispatchEvent(new Event("change"));

            })
        }
        if (onInput) {
            input?.addEventListener("input", onInput);
            element.querySelector("button.search-input-clear")?.addEventListener("click", event => {
                event.stopPropagation();
                input.value = "";
                input.dispatchEvent(new Event("input"));

            })
        }
        if (onClick) {
            const button = element?.matches('button')
                ? element
                : element?.closest('button') || element?.querySelector('button');

            button?.addEventListener('click', onClick);
        }
    }
}
const inputHtml = (inputData) => {
    switch (inputData.type) {
        case inputTypes.TEXT_INPUT:
            return textInput(inputData);
        case inputTypes.SEARCH_INPUT:
            return searchInput(inputData);
        case inputTypes.NUM_INPUT:
            return numberInput(inputData);
        case inputTypes.BUTTON:
            return button(inputData);
        case inputTypes.ICON_BUTTON:
            return iconButton(inputData);
        case inputTypes.CHECKBOX:
            return checkbox(inputData);
        case inputTypes.ICON_CHECKBOX:
            return iconCheckbox(inputData);
        case inputTypes.STATEBOX:
            return statebox(inputData);
        case inputTypes.RADIO:
            return radioButton(inputData);
        case inputTypes.SELECTOR:
            return selectorInput(inputData);
        case inputTypes.GROUP:
            return group(inputData)
        case inputTypes.COLOR:
            return colorInput(inputData);
        case inputTypes.TEXT:
            return plainText(inputData);
        case inputTypes.STEPPER:
            return stepper(inputData);
        case inputTypes.DIVIDER:
            return divider();
        case inputTypes.CONTAINER:
            return container(inputData);
        default:
            return `[${inputData.type} N/A]`;
    }
}
const inputTypes = Object.freeze({
    CHECKBOX: "checkbox",
    ICON_CHECKBOX: "iconCheckbox",
    STATEBOX: "statebox",
    RADIO: "radio",
    NUM_INPUT: "number",
    TEXT_INPUT: "text",
    SEARCH_INPUT: "search",
    SELECTOR: "selector",
    BUTTON: "button",
    ICON_BUTTON: "iconButton",
    GROUP: "group",
    COLOR: "color",
    TEXT: "plain-text",
    STEPPER: "stepper",
    DIVIDER: "divider",
    CONTEXT_BUTTON: "context_button",
    CONTAINER: "container",
})
export { inputTypes, inputHtml as input, inputElement, addEvents }
// export { checkbox, statebox, radioButton, numberInput, textInput, searchInput, selectorInput, button, }