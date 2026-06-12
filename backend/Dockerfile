FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app.py .
COPY best_dl_model_lstm.h5 .
COPY best_ml_model_logistic_regression.pkl .

EXPOSE 7860

CMD ["python", "app.py"]