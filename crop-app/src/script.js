import 'croppie/croppie.css';
import Croppie from 'croppie';

// Получение DOM-элементов
const uploadInput = document.getElementById('uploadImage');
const previewContainer = document.getElementById('imagePreview');
const downloadButton = document.getElementById('downloadButton');
const errorMessage = document.getElementById('errorMessage');

// Максимально допустимый размер файла — 300 КБ
const MAX_FILE_SIZE = 300 * 1024;

// Экземпляр Croppie хранится на уровне модуля, чтобы обработчик кнопки
// всегда обращался к актуальному превью, а не к «своему» экземпляру
let croppieInstance = null;

// Функция получения единственного экземпляра Croppie.
// Экземпляр создаётся один раз, а новая картинка подгружается через bind():
// пересоздавать Croppie на каждый файл не нужно и небезопасно
function getCroppie() {
    if (!croppieInstance) {
        const el = document.createElement('div');
        previewContainer.appendChild(el);

        croppieInstance = new Croppie(el, {
            viewport: { width: 200, height: 200 },
            boundary: { width: 300, height: 300 }
        });
    }

    return croppieInstance;
}

// Загрузка изображения в Croppie.
// bind() асинхронный, поэтому возвращаем промис и показываем кнопку
// «Скачать» только после реальной загрузки картинки
function bindImage(imgSrc) {
    return getCroppie().bind({ url: imgSrc });
}

// Чтение файла в data URL через Promise (учитывает ошибку чтения)
function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error || new Error('Ошибка чтения файла'));
        reader.readAsDataURL(file);
    });
}

// Текст ошибки может быть не у всех значений, поэтому проверяем защитно
function describeError(error) {
    return error && error.message ? error.message : String(error);
}

// Вывод сообщения об ошибке под превью (пустая строка — скрыть сообщение)
function setMessage(text) {
    if (errorMessage) errorMessage.textContent = text;
}

// Показываем или прячем кнопку скачивания
function setDownloadAvailable(isAvailable) {
    downloadButton.classList.toggle('hidden', !isAvailable);
    downloadButton.disabled = !isAvailable;
}

// Ошибка: показываем текст и запрещаем скачивание
function showError(text) {
    setMessage(text);
    setDownloadAvailable(false);
}

// Убираем сообщение и разрешаем скачивание
function showReady() {
    setMessage('');
    setDownloadAvailable(true);
}

// Обработчик события изменения input-файла
async function handleFileSelected() {
    const file = uploadInput.files && uploadInput.files[0];
    if (!file) return;

    // Пока идёт загрузка нового файла, скачивание недоступно
    setDownloadAvailable(false);
    setMessage('');

    // У некоторых файлов MIME-тип может быть пустым — тогда проверку выполнит Croppie
    if (file.type && !file.type.startsWith('image/')) {
        showError('Можно выбрать только файл изображения.');
        return;
    }

    if (file.size > MAX_FILE_SIZE) {
        showError(`Файл больше разрешенного размера! Максимум ${MAX_FILE_SIZE / 1024} КБ.`);
        return;
    }

    try {
        // Блокируем input на время загрузки, чтобы два bind() не выполнялись одновременно
        uploadInput.disabled = true;
        const base64Img = await readFileAsDataURL(file);
        await bindImage(base64Img);
        showReady(); // Показываем кнопку скачивания
    } catch (e) {
        showError('Не удалось загрузить изображение: ' + describeError(e));
        console.error('Ошибка при загрузке изображения:', e);
    } finally {
        // Сбрасываем выбор, чтобы тот же файл можно было выбрать повторно
        uploadInput.value = '';
        uploadInput.disabled = false;
    }
}

// Обработчик кнопки скачивания вешается один раз — иначе на каждый
// выбранный файл добавлялся новый слушатель и картинка скачивалась несколько раз
async function handleDownload() {
    if (!croppieInstance) {
        showError('Сначала загрузите изображение.');
        return;
    }

    downloadButton.disabled = true;
    try {
        const blob = await croppieInstance.result({
            type: 'blob',
            size: 'viewport'
        });
        downloadCroppedImage(blob);
    } catch (e) {
        // Кнопку не прячем: пользователь может попробовать скачать ещё раз
        setMessage('Ошибка при обработке изображения: ' + describeError(e));
        console.error('Ошибка при обработке изображения:', e);
    } finally {
        downloadButton.disabled = false;
    }
}

// Функция для скачивания изображения
function downloadCroppedImage(blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cropped-image.png';
    document.body.appendChild(a);
    a.click();
    a.remove();

    // Освобождаем память, занятую blob-ом (отложенно — браузер должен успеть запустить скачивание)
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Подписка обработчиков выполняется один раз при загрузке модуля
uploadInput.addEventListener('change', handleFileSelected);
downloadButton.addEventListener('click', handleDownload);