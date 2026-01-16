import 'croppie/croppie.css';
import Croppie from 'croppie';

// Получение DOM-элементов
const uploadInput = document.getElementById('uploadImage');
const previewContainer = document.getElementById('imagePreview');
const downloadButton = document.getElementById('downloadButton');
let croppedImageBlob;

// Функция инициализации Croppie
function initializeCroppie(imgSrc) {
    const el = document.createElement('img');
    el.src = imgSrc;
    previewContainer.innerHTML = '';
    previewContainer.appendChild(el);

    // Создаем экземпляр Croppie
    let croppieInstance = new Croppie(el, {
        viewport: { width: 200, height: 200 },
        boundary: { width: 300, height: 300 }
    });

    return croppieInstance;
}

// Обработчик события изменения input-файла
uploadInput.addEventListener('change', async () => {
    if (!uploadInput.files || !uploadInput.files.length) return;

    const file = uploadInput.files[0];
    if (file.size > 300 * 1024) {
        alert("Файл больше разрешенного размера!");
        return;
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = function () {
        const base64Img = this.result;
        const croppieInstance = initializeCroppie(base64Img);

        // Загрузка обработчика кнопок
        downloadButton.style.display = 'block'; // Показываем кнопку скачивания
        downloadButton.addEventListener('click', async () => {
            try {
                await croppieInstance.result({
                    type: 'blob',
                    size: 'viewport'
                }).then((blob) => {
                    croppedImageBlob = blob;
                    downloadCroppedImage(blob); // Скачать итоговую картинку
                });
            } catch (e) {
                console.error('Ошибка при обработке изображения:', e.message);
            }
        });
    };
});

// Функция для скачивания изображения
function downloadCroppedImage(blob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'cropped-image.png';
    a.click();
}

// По умолчанию кнопка скрыта
downloadButton.style.display = 'none';